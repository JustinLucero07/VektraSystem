# Vektra Systems — sitio web

Sitio web de Vektra Systems: Node.js + Express sirviendo un frontend estático (HTML/CSS/JS) con animaciones nativas (CSS + IntersectionObserver, sin librerías) y SEO optimizado.

## Estructura

```
server.js              → servidor Express: compresión, caché, seguridad, URLs limpias y API
package.json
content/blog/*.html    → artículos del blog (fuente)
scripts/build-blog.js  → genera public/blog/*.html, el listado y el sitemap
public/
  *.html               → páginas del sitio
  blog/*.html          → artículos generados (no editar a mano)
  en/                  → páginas en inglés
  css/style.css
  js/main.js           → menú, cotizador, formularios, auditoría, filtros
  img/                 → imágenes (img/og = 1200×630 para redes, img/icons = favicon y PWA)
  robots.txt, sitemap.xml, manifest.json
data/leads.jsonl       → respaldo local de formularios (no se sube al repo)
```

## Blog

1. Crea `content/blog/mi-articulo.html` con el comentario JSON de metadatos al inicio (copia uno existente).
2. Ejecuta `node scripts/build-blog.js`.
3. Revisa con `npm start` y sube los cambios.

## Ritmo de fondos (claro / oscuro)

Todas las páginas siguen el mismo patrón: cabecera oscura → secciones alternando claro y oscuro → preguntas frecuentes en claro → CTA final oscuro. Si agregas o reordenas secciones, ejecuta:

```bash
python3 scripts/rhythm.py
```

y el script vuelve a asignar las clases `theme-light` / `tone-dark` a cada sección.

## Variables de entorno (Hostinger → Variables de entorno)

| Variable | Para qué sirve |
| --- | --- |
| `LEADS_WEBHOOK_URL` | Webhook (por ejemplo de n8n) que recibe cada formulario en JSON |
| `RESEND_API_KEY` y `MAIL_FROM` | Envío de correos con [Resend](https://resend.com): avisos de formularios y presupuestos al cliente. `MAIL_FROM` debe ser un remitente verificado, p. ej. `Vektra Systems <web@vektrasystems.com>` |
| `CONTACT_TO` | Correo que recibe las solicitudes (por defecto `info@vektrasystems.com`) |
| `PAGESPEED_API_KEY` | Clave gratuita de Google PageSpeed Insights para la auditoría web. Sin ella Google limita mucho las consultas |

Si no configuras ni el webhook ni Resend, los formularios se guardan en `data/leads.jsonl` y la página le pide al visitante que envíe también su solicitud por WhatsApp, así no se pierde ningún contacto.

## Probar en tu computadora

```bash
npm install
npm start
```

Abre http://localhost:3000

## Subir a GitHub

Desde esta carpeta (`VektraSystem`):

```bash
git init                          # si aún no está inicializado
git add .
git commit -m "Rediseño de vektrasystems.com"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
git push -u origin main
```

## Conectar con Hostinger

En hPanel, en la pantalla "Implementa tu app web" → **Despliega desde GitHub**:

1. Conecta tu cuenta de GitHub y selecciona el repositorio que acabas de crear.
2. Cuando pida el tipo de app / stack: elige **Node.js**.
3. Comando de instalación: `npm install`
4. Comando de inicio: `npm start` (o `node server.js`)
5. Puerto: la app usa `process.env.PORT`, así que toma automáticamente el puerto que Hostinger le asigne — no hace falta configurarlo a mano.
6. Guarda y despliega. Cada vez que hagas `git push` a `main`, puedes volver a desplegar desde el mismo panel para actualizar el sitio en vivo.

## SEO

- Meta title, description, Open Graph y Twitter Card ya configurados en `public/index.html`.
- `sitemap.xml` y `robots.txt` incluidos en `public/`.
- Datos estructurados (schema.org `ProfessionalService`) para que Google entienda mejor el negocio.
- Se corrigió un bug del sitio anterior: el `canonical` apuntaba a `localhost` en vez de `https://vektrasystems.com/`.
- Después de publicar, registra el dominio en [Google Search Console](https://search.google.com/search-console) y envía el sitemap (`https://vektrasystems.com/sitemap.xml`) para que Google indexe el sitio más rápido.
