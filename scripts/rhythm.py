#!/usr/bin/env python3
"""Aplica el ritmo de fondos del sitio a cada página de public/.

Regla: cabecera oscura → bloques alternando claro/oscuro → preguntas
frecuentes siempre en claro → CTA final oscuro.

Uso:  python3 scripts/rhythm.py
"""
import glob, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', 'public')
HEAD = {'hero', 'page-hero', 'hero-modern-section', 'products-hero-section', 'audit-hero',
        'audit-results-section', 'calc-section', 'breadcrumb', 'client-logos-section', 'pf-strip'}
STRIP = {'theme-light', 'theme-dark', 'tone-light', 'tone-dark', 'bg-white', 'bg-paper',
         'bg-ink', 'bg-ink-deep', 'bg-midnight'}
SKIP_FILES = {'contacto.html', '404.html'}
TAG = re.compile(r'<(/?)(section|div|nav|article|aside|header)\b([^>]*)>', re.I)

def top_level(main):
    """Devuelve (inicio, fin_etiqueta_apertura, atributos) de cada hijo directo de <main>."""
    out, depth, cur = [], 0, None
    for m in TAG.finditer(main):
        closing = m.group(1) == '/'
        if not closing:
            if depth == 0:
                cur = (m.start(), m.end(), m.group(3))
            depth += 1
        else:
            depth -= 1
            if depth == 0 and cur:
                out.append(cur); cur = None
    return out

def classes_of(attrs):
    m = re.search(r'class="([^"]*)"', attrs)
    return m.group(1).split() if m else []

def set_classes(tag_html, classes):
    if 'class="' in tag_html:
        return re.sub(r'class="[^"]*"', 'class="%s"' % ' '.join(classes), tag_html, count=1)
    return tag_html.replace('<section', '<section class="%s"' % ' '.join(classes), 1).replace(
        '<div', '<div class="%s"' % ' '.join(classes), 1) if classes else tag_html

def process(path):
    s = open(path, encoding='utf-8').read()
    a = s.find('<main'); b = s.find('</main>')
    if a < 0 or b < 0:
        return None
    a = s.index('>', a) + 1
    main = s[a:b]
    items = top_level(main)
    seq, prev, edits = [], 'D', []
    in_head = True
    for start, end, attrs in items:
        cls = classes_of(attrs)
        tag = main[start:end]
        if in_head and (set(cls) & HEAD or not seq and not cls):
            seq.append('H'); continue
        in_head = False
        if 'final-cta-section' in cls:
            new = [c for c in cls if c not in STRIP]
            edits.append((start, end, set_classes(tag, new))); seq.append('C'); prev = 'D'; continue
        want = 'L' if prev == 'D' else 'D'
        if 'vekti-section' in cls:  # vitrina del asistente: siempre oscura
            want = 'D'
        if 'faq-section' in cls:
            want = 'L'
        new = [c for c in cls if c not in STRIP] + (['theme-light'] if want == 'L' else ['tone-dark'])
        edits.append((start, end, set_classes(tag, new)))
        seq.append(want); prev = want
    for start, end, new_tag in reversed(edits):
        main = main[:start] + new_tag + main[end:]
    s = s[:a] + main + s[b:]
    open(path, 'w', encoding='utf-8').write(s)
    return ''.join(seq)

if __name__ == '__main__':
    files = sorted(glob.glob(os.path.join(ROOT, '*.html')) + glob.glob(os.path.join(ROOT, 'en', '*.html')))
    for f in files:
        if os.path.basename(f) in SKIP_FILES:
            continue
        r = process(f)
        print(f'{os.path.relpath(f, ROOT):38} {r}')
