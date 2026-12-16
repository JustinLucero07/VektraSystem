'use strict';

/**
 * Vektra Systems — servidor web
 * Sin dependencias además de Express: compresión (zlib), caché, cabeceras de
 * seguridad, URLs limpias y recepción de formularios (/api/contacto, /api/cotizacion).
 *
 * Variables de entorno (todas opcionales):
 *   PORT              Puerto (Hostinger lo asigna solo)
 *   LEADS_WEBHOOK_URL Webhook (p. ej. n8n) que recibe cada solicitud en JSON
 *   RESEND_API_KEY    Clave de https://resend.com para enviar correos
 *   MAIL_FROM         Remitente verificado en Resend, p. ej. "Vektra Systems <web@vektrasystems.com>"
 *   CONTACT_TO        Correo que recibe las solicitudes (por defecto info@vektrasystems.com)
 *   GA4_ID            ID de Google Analytics 4, p. ej. G-ABC123XYZ (activa la analítica en todas las páginas)
 *   CLARITY_ID        ID de proyecto de Microsoft Clarity, p. ej. abcd1234ef (mapas de calor y grabaciones)
 */

const express = require('express');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const CONTACT_TO = process.env.CONTACT_TO || 'info@vektrasystems.com';

app.disable('x-powered-by');
app.set('trust proxy', true);

// ---------------------------------------------------------------------------
// 1. Cabeceras de seguridad
// ---------------------------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
});

// ---------------------------------------------------------------------------
// 2. URLs limpias: /pagina.html → /pagina, /index.html → /, sin barra final
// ---------------------------------------------------------------------------
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const [pathname, query = ''] = req.originalUrl.split('?');
  const qs = query ? '?' + query : '';
  if (/\/index\.html$/.test(pathname)) {
    return res.redirect(301, pathname.replace(/index\.html$/, '') + qs);
  }
  if (pathname.endsWith('.html') && pathname !== '/404.html') {
    return res.redirect(301, pathname.slice(0, -5) + qs);
  }
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return res.redirect(301, pathname.replace(/\/+$/, '') + qs);
  }
  next();
});

// ---------------------------------------------------------------------------
// 3. Archivos de texto (HTML, CSS, JS, SVG…) comprimidos y con caché
// ---------------------------------------------------------------------------
const TEXT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};
const compressedCache = new Map(); // clave: ruta + mtime + codificación

// Versión de CSS/JS según su fecha de modificación: el HTML siempre apunta
// a la versión actual, así el navegador nunca mezcla HTML nuevo con CSS viejo.
const VERSIONED_ASSETS = ['/css/style.css', '/js/main.js', '/js/vekti.js', '/img/loader.svg'];
async function assetVersions() {
  const out = {};
  await Promise.all(VERSIONED_ASSETS.map(async (a) => {
    try {
      const st = await fsp.stat(path.join(PUBLIC_DIR, a));
      out[a] = Math.floor(st.mtimeMs).toString(36);
    } catch (e) { /* archivo ausente */ }
  }));
  return out;
}

function cacheControlFor(ext, versioned) {
  if (ext === '.html') return 'no-cache';
  if (versioned) return 'public, max-age=31536000, immutable';
  if (ext === '.xml' || ext === '.txt') return 'public, max-age=3600';
  return 'public, max-age=604800'; // 7 días para CSS/JS/SVG/JSON
}

async function resolveTextFile(urlPath) {
  let rel;
  try {
    rel = decodeURIComponent(urlPath);
  } catch (e) {
    return null;
  }
  if (rel.includes('\0')) return null;
  const candidates = [];
  if (rel === '/') candidates.push('/index.html');
  else if (path.extname(rel)) candidates.push(rel);
  else candidates.push(rel + '.html');

  for (const c of candidates) {
    const full = path.join(PUBLIC_DIR, path.normalize(c));
    if (!full.startsWith(PUBLIC_DIR + path.sep)) return null;
    try {
      const stat = await fsp.stat(full);
      if (stat.isFile()) return { full, stat, ext: path.extname(full).toLowerCase() };
    } catch (e) { /* siguiente candidato */ }
  }
  return null;
}

function pickEncoding(req) {
  const accept = req.headers['accept-encoding'] || '';
  if (/\bbr\b/.test(accept)) return 'br';
  if (/\bgzip\b/.test(accept)) return 'gzip';
  return null;
}

// Analítica opcional: se inserta en cada página solo si hay IDs válidos en el entorno
const GA4_ID = /^G-[A-Z0-9]{4,20}$/.test(process.env.GA4_ID || '') ? process.env.GA4_ID : '';
const CLARITY_ID = /^[a-z0-9]{6,20}$/i.test(process.env.CLARITY_ID || '') ? process.env.CLARITY_ID : '';
const ANALYTICS_SNIPPET =
  (GA4_ID
    ? '<script async src="https://www.googletagmanager.com/gtag/js?id=' + GA4_ID + '"></script>' +
      '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","' + GA4_ID + '");</script>'
    : '') +
  (CLARITY_ID
    ? '<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","' + CLARITY_ID + '");</script>'
    : '');
if ((process.env.GA4_ID && !GA4_ID) || (process.env.CLARITY_ID && !CLARITY_ID)) {
  console.warn('[analítica] GA4_ID o CLARITY_ID con formato no válido: se ignoran.');
}

async function sendText(req, res, file, status = 200) {
  const type = TEXT_TYPES[file.ext];
  const versions = file.ext === '.html' ? await assetVersions() : null;
  const vtag = versions ? '-' + Object.values(versions).join('.') : '';
  const etag = '"' + file.stat.size.toString(16) + '-' + Math.floor(file.stat.mtimeMs).toString(16) + vtag + '"';
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', cacheControlFor(file.ext, Boolean(req.query && req.query.v)));
  res.setHeader('Vary', 'Accept-Encoding');
  res.setHeader('ETag', etag);
  if (status === 200 && req.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }

  const encoding = pickEncoding(req);
  const key = file.full + ':' + file.stat.mtimeMs + vtag + ':' + (encoding || 'identity');
  let body = compressedCache.get(key);
  if (!body) {
    let raw = await fsp.readFile(file.full);
    if (versions) {
      let html = raw.toString('utf8');
      for (const [asset, v] of Object.entries(versions)) {
        html = html.split('"' + asset + '"').join('"' + asset + '?v=' + v + '"');
      }
      if (ANALYTICS_SNIPPET) html = html.replace('</head>', ANALYTICS_SNIPPET + '</head>');
      raw = Buffer.from(html, 'utf8');
    }
    if (encoding === 'br') {
      body = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } });
    } else if (encoding === 'gzip') {
      body = zlib.gzipSync(raw, { level: 9 });
    } else {
      body = raw;
    }
    compressedCache.set(key, body);
  }
  if (encoding) res.setHeader('Content-Encoding', encoding);
  res.setHeader('Content-Length', body.length);
  res.status(status);
  if (req.method === 'HEAD') return res.end();
  res.end(body);
}

app.use(async (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (req.path.startsWith('/api/')) return next();
  try {
    const file = await resolveTextFile(req.path);
    if (!file || !TEXT_TYPES[file.ext]) return next();
    await sendText(req, res, file);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// 4. Imágenes, fuentes y demás binarios
// ---------------------------------------------------------------------------
app.use(express.static(PUBLIC_DIR, {
  extensions: ['html'],
  redirect: false,
  maxAge: '30d',
}));

// ---------------------------------------------------------------------------
// 5. Formularios: /api/contacto y /api/cotizacion
// ---------------------------------------------------------------------------
function makeLimiter(max, windowMs) {
  const buckets = new Map();
  return function limited(ip) {
    const now = Date.now();
    const hits = (buckets.get(ip) || []).filter((t) => now - t < windowMs);
    hits.push(now);
    buckets.set(ip, hits);
    if (buckets.size > 5000) buckets.clear();
    return hits.length > max;
  };
}
const rateLimited = makeLimiter(6, 10 * 60 * 1000);     // formularios

const clean = (v, max = 500) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function saveLead(lead) {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  await fsp.appendFile(path.join(DATA_DIR, 'leads.jsonl'), JSON.stringify(lead) + '\n');
}

async function sendEmail({ to, subject, html, replyTo }) {
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) return false;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, html, reply_to: replyTo }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ': ' + (await r.text()).slice(0, 200));
  return true;
}

async function postWebhook(lead) {
  if (!process.env.LEADS_WEBHOOK_URL) return false;
  const r = await fetch(process.env.LEADS_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('Webhook ' + r.status);
  return true;
}

function leadTable(fields) {
  return '<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' +
    Object.entries(fields)
      .filter(([, v]) => v)
      .map(([k, v]) => '<tr><td style="color:#555;vertical-align:top"><b>' + escapeHtml(k) + '</b></td><td>' + escapeHtml(String(v)).replace(/\n/g, '<br>') + '</td></tr>')
      .join('') +
    '</table>';
}

/** Guarda la solicitud y la reenvía por los canales configurados. */
async function deliverLead(lead, extraEmail) {
  await saveLead(lead);
  const results = await Promise.allSettled([
    postWebhook(lead),
    sendEmail({
      to: CONTACT_TO,
      subject: lead.subject,
      html: '<h2 style="font-family:Arial,sans-serif">' + escapeHtml(lead.subject) + '</h2>' + leadTable(lead.fields),
      replyTo: lead.fields.Email || undefined,
    }),
    extraEmail ? sendEmail(extraEmail) : Promise.resolve(false),
  ]);
  results.forEach((r) => { if (r.status === 'rejected') console.error('[leads]', r.reason && r.reason.message); });
  // "notified" = llegó por al menos un canal externo (webhook o correo interno)
  return results.slice(0, 2).some((r) => r.status === 'fulfilled' && r.value === true);
}

const api = express.Router();
api.use(express.json({ limit: '20kb' }));

api.use((req, res, next) => {
  if (rateLimited(req.ip)) {
    return res.status(429).json({ ok: false, error: 'Demasiadas solicitudes. Intenta de nuevo en unos minutos.' });
  }
  // Honeypot: los bots suelen llenar este campo oculto
  if (req.body && clean(req.body.website)) return res.json({ ok: true, notified: true });
  next();
});

api.post('/contacto', async (req, res) => {
  const b = req.body || {};
  const fields = {
    Nombre: clean(b.nombre, 120),
    Empresa: clean(b.empresa, 120),
    WhatsApp: clean(b.whatsapp, 40),
    Email: clean(b.email, 160),
    'Solución requerida': clean(b.tipo, 120),
    Presupuesto: clean(b.presupuesto, 120),
    Mensaje: clean(b.mensaje, 4000),
  };
  if (!fields.Nombre || !fields.WhatsApp || !isEmail(fields.Email) || !fields.Mensaje) {
    return res.status(400).json({ ok: false, error: 'Revisa los campos obligatorios.' });
  }
  const lead = {
    id: crypto.randomUUID(),
    type: 'contacto',
    date: new Date().toISOString(),
    page: clean(b.page, 200),
    subject: 'Nueva solicitud de cotización — ' + fields.Nombre,
    fields,
  };
  try {
    const notified = await deliverLead(lead);
    res.json({ ok: true, notified });
  } catch (err) {
    console.error('[contacto]', err);
    res.status(500).json({ ok: false, error: 'No pudimos registrar tu solicitud.' });
  }
});

api.post('/cotizacion', async (req, res) => {
  const b = req.body || {};
  const fields = {
    Nombre: clean(b.nombre, 120),
    Email: clean(b.email, 160),
    Solución: clean(b.solucion, 200),
    'Tipo de proyecto': clean(b.tipo, 120),
    Funcionalidades: clean(b.funcionalidades, 400),
    'Presupuesto estimado': clean(b.total, 20),
  };
  if (!isEmail(fields.Email) || !fields.Solución) {
    return res.status(400).json({ ok: false, error: 'Escribe un correo válido.' });
  }
  const lead = {
    id: crypto.randomUUID(),
    type: 'cotizacion',
    date: new Date().toISOString(),
    page: clean(b.page, 200),
    subject: 'Presupuesto calculado en la web — ' + fields.Email,
    fields,
  };
  const clientEmail = {
    to: fields.Email,
    replyTo: CONTACT_TO,
    subject: 'Tu presupuesto estimado con Vektra Systems',
    html:
      '<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;max-width:560px">' +
      '<p>Hola' + (fields.Nombre ? ' ' + escapeHtml(fields.Nombre) : '') + ',</p>' +
      '<p>Este es el presupuesto referencial que calculaste en vektrasystems.com:</p>' +
      leadTable({ Solución: fields.Solución, 'Tipo de proyecto': fields['Tipo de proyecto'], Funcionalidades: fields.Funcionalidades, 'Presupuesto estimado': fields['Presupuesto estimado'] }) +
      '<p>Es un valor de referencia. Para confirmarlo con alcance y fechas cerradas, responde a este correo o escríbenos por WhatsApp: ' +
      '<a href="https://wa.me/593968756290">+593 96 875 6290</a>.</p>' +
      '<p>— Ing. Justin Lucero, Vektra Systems</p></div>',
  };
  try {
    const notified = await deliverLead(lead, clientEmail);
    res.json({ ok: true, notified, emailed: Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM) });
  } catch (err) {
    console.error('[cotizacion]', err);
    res.status(500).json({ ok: false, error: 'No pudimos enviar tu presupuesto.' });
  }
});

// Vekti: el visitante deja su nombre y WhatsApp dentro del chat
api.post('/vekti-lead', async (req, res) => {
  const b = req.body || {};
  const fields = {
    Nombre: clean(b.nombre, 120),
    WhatsApp: clean(b.whatsapp, 40),
    Resumen: clean(b.resumen, 600),
    'Última pregunta': clean(b.pregunta, 600),
  };
  if (!fields.Nombre || !/^[+\d][\d\s()-]{6,}$/.test(fields.WhatsApp)) {
    return res.status(400).json({ ok: false, error: 'Escribe tu nombre y un número de WhatsApp válido.' });
  }
  const lead = {
    id: crypto.randomUUID(),
    type: 'vekti',
    date: new Date().toISOString(),
    page: clean(b.page, 200),
    subject: 'Nuevo contacto desde el chat de Vekti — ' + fields.Nombre,
    fields,
  };
  try {
    const notified = await deliverLead(lead);
    res.json({ ok: true, notified });
  } catch (err) {
    console.error('[vekti-lead]', err);
    res.status(500).json({ ok: false, error: 'No pudimos guardar tus datos.' });
  }
});

// Auditoría web gratuita: resumen de Google PageSpeed Insights
const auditCache = new Map();
api.get('/auditoria', async (req, res) => {
  let target;
  try {
    let raw = clean(req.query.url, 300);
    if (!/^https?:\/\//i.test(raw)) raw = 'https://' + raw;
    target = new URL(raw);
    if (!/^https?:$/.test(target.protocol) || !target.hostname.includes('.') ||
        /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(target.hostname)) throw new Error('bad');
  } catch (e) {
    return res.status(400).json({ ok: false, error: 'Escribe una dirección web válida, por ejemplo tuempresa.com' });
  }
  const strategy = req.query.strategy === 'desktop' ? 'desktop' : 'mobile';
  const key = target.href + '|' + strategy;
  const cached = auditCache.get(key);
  if (cached && Date.now() - cached.t < 30 * 60 * 1000) return res.json(cached.data);

  const params = new URLSearchParams({ url: target.href, strategy, locale: 'es' });
  ['PERFORMANCE', 'SEO', 'ACCESSIBILITY', 'BEST_PRACTICES'].forEach((c) => params.append('category', c));
  if (process.env.PAGESPEED_API_KEY) params.set('key', process.env.PAGESPEED_API_KEY);

  try {
    const r = await fetch('https://www.googleapis.com/pagespeedonline/v5/runPagespeed?' + params, {
      signal: AbortSignal.timeout(90000),
    });
    const json = await r.json();
    if (!r.ok) {
      const msg = r.status === 429
        ? 'El servicio de Google está saturado. Intenta de nuevo en un minuto.'
        : 'Google no pudo analizar esa dirección. Revisa que el sitio esté en línea.';
      return res.status(502).json({ ok: false, error: msg });
    }
    const lh = json.lighthouseResult;
    const score = (id) => (lh.categories[id] ? Math.round(lh.categories[id].score * 100) : null);
    const metric = (id) => (lh.audits[id] ? { value: lh.audits[id].displayValue, score: lh.audits[id].score } : null);
    const opportunities = Object.values(lh.audits)
      .filter((a) => a.details && a.details.type === 'opportunity' && a.score !== null && a.score < 0.9)
      .sort((a, b) => (b.details.overallSavingsMs || 0) - (a.details.overallSavingsMs || 0))
      .slice(0, 5)
      .map((a) => ({ title: a.title, savings: a.displayValue || '' }));
    const data = {
      ok: true,
      url: lh.finalDisplayedUrl || lh.finalUrl || target.href,
      strategy,
      scores: {
        performance: score('performance'),
        seo: score('seo'),
        accessibility: score('accessibility'),
        bestPractices: score('best-practices'),
      },
      metrics: {
        lcp: metric('largest-contentful-paint'),
        fcp: metric('first-contentful-paint'),
        tbt: metric('total-blocking-time'),
        cls: metric('cumulative-layout-shift'),
        si: metric('speed-index'),
      },
      opportunities,
    };
    auditCache.set(key, { t: Date.now(), data });
    if (auditCache.size > 300) auditCache.clear();
    res.json(data);
  } catch (err) {
    console.error('[auditoria]', err.message);
    res.status(504).json({ ok: false, error: 'El análisis tardó demasiado. Intenta de nuevo.' });
  }
});

api.use((req, res) => res.status(404).json({ ok: false, error: 'No encontrado' }));
app.use('/api', api);

// ---------------------------------------------------------------------------
// 6. 404 y errores
// ---------------------------------------------------------------------------
app.use(async (req, res) => {
  const file = await resolveTextFile('/404.html');
  if (!file) return res.status(404).send('Página no encontrada');
  sendText(req, res, file, 404);
});

app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error(err);
  if (req.path.startsWith('/api/')) return res.status(500).json({ ok: false, error: 'Error interno' });
  res.status(500).send('Error interno del servidor');
});

app.listen(PORT, () => {
  console.log(`Vektra Systems corriendo en http://localhost:${PORT}`);
});
