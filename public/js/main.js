/**
 * VEKTRA SYSTEMS — CLIENT SCRIPT
 * Sin dependencias externas. Mejora progresiva: todo el contenido es usable sin JS.
 */

(function () {
  'use strict';

  var WA_NUMBER = '593968756290';
  var root = document.documentElement;
  root.classList.add('js');

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---- 0. Pantalla de carga (primera visita de la sesión) ----
  var loaderActive = root.classList.contains('show-loader');
  var afterLoader = [];
  var whenLoaderDone = function (fn) { if (loaderActive) afterLoader.push(fn); else fn(); };
  if (loaderActive) {
    var quick = root.classList.contains('loader-quick');
    var MIN_MS = quick ? 750 : 1750;   // intro completa la 1.ª vez, versión rápida al navegar
    var MAX_MS = quick ? 2500 : 3200;  // nunca esperar más que esto
    var finished = false;
    var finishLoader = function () {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem('vkIntro', '1'); } catch (e) { /* modo privado */ }
      root.classList.add('loader-out');
      setTimeout(function () {
        root.classList.remove('show-loader', 'loader-out', 'loader-quick');
        loaderActive = false;
        afterLoader.forEach(function (fn) { fn(); });
        afterLoader = [];
      }, 600);
    };
    var scheduleFinish = function () {
      setTimeout(finishLoader, Math.max(0, MIN_MS - performance.now()));
    };
    if (document.readyState === 'complete') scheduleFinish();
    else window.addEventListener('load', scheduleFinish, { once: true });
    setTimeout(finishLoader, MAX_MS);
  }

  // ---- 1. Año actual en el footer ----
  var yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // ---- 3. Navbar: sombra al hacer scroll ----
  var nav = document.querySelector('.nav');
  if (nav) {
    var onScrollNav = function () {
      nav.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScrollNav, { passive: true });
    onScrollNav();
  }

  // ---- 4. Ocultar WhatsApp flotante cerca del footer ----
  var floatEls = document.querySelectorAll('.float-whatsapp, .mobile-cta-bar');
  var footer = document.querySelector('.footer');
  if (floatEls.length && footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        floatEls.forEach(function (el) { el.classList.toggle('is-hidden', entry.isIntersecting); });
      });
    }, { threshold: 0.1 }).observe(footer);
  }

  // ---- 5. Menú móvil ----
  var burger = document.getElementById('burger');
  var navLinks = document.getElementById('navLinks');

  if (burger && navLinks) {
    var overlay = document.querySelector('.nav-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'nav-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    }

    var setMenu = function (open) {
      navLinks.classList.toggle('open', open);
      burger.classList.toggle('open', open);
      overlay.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
      if (open) {
        var first = navLinks.querySelector('a');
        if (first) first.focus({ preventScroll: true });
      }
    };

    burger.addEventListener('click', function () {
      setMenu(!navLinks.classList.contains('open'));
    });
    overlay.addEventListener('click', function () { setMenu(false); });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        setMenu(false);
        burger.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1140 && navLinks.classList.contains('open')) setMenu(false);
    });
  }

  // ---- 5b. Menús desplegables (Servicios / Empresa) ----
  var dropdowns = document.querySelectorAll('.nav-dd');
  if (dropdowns.length) {
    var closeAll = function (except) {
      dropdowns.forEach(function (dd) {
        if (dd === except) return;
        dd.classList.remove('is-open');
        var b = dd.querySelector('.nav-dd-btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    };
    dropdowns.forEach(function (dd) {
      var btn = dd.querySelector('.nav-dd-btn');
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = !dd.classList.contains('is-open');
        closeAll(dd);
        dd.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      dd.addEventListener('focusout', function (e) {
        if (!dd.contains(e.relatedTarget) && window.innerWidth > 1140) {
          dd.classList.remove('is-open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-dd') && window.innerWidth > 1140) closeAll();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = document.querySelector('.nav-dd.is-open');
      if (open) {
        closeAll();
        var b = open.querySelector('.nav-dd-btn');
        if (b) b.focus();
      }
    });
  }

  // ---- Utilidades de formularios ----
  function setStatus(el, kind, text, linkHref, linkText) {
    if (!el) return;
    el.className = 'form-status is-' + kind;
    el.textContent = text;
    // Vekti celebra los envíos exitosos
    if (kind === 'ok') {
      var bot = document.createElement('img');
      bot.src = '/img/bot/pulgar.webp';
      bot.alt = '';
      bot.width = 214;
      bot.height = 326;
      bot.className = 'form-status-bot';
      el.insertBefore(bot, el.firstChild);
    }
    if (linkHref) {
      var a = document.createElement('a');
      a.href = linkHref;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = linkText || 'Escríbenos por WhatsApp';
      el.appendChild(a);
    }
  }

  function submitJSON(url, payload, form, statusEl, onSuccess, fallbackWa) {
    var btn = form.querySelector('[type="submit"]');
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    setStatus(statusEl, 'busy', 'Enviando…');
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.httpOk = r.ok; return j; }); })
      .then(function (res) {
        if (!res.httpOk || !res.ok) throw new Error(res.error || 'Error');
        onSuccess(res);
      })
      .catch(function (err) {
        setStatus(statusEl, 'error', (err && err.message && err.message !== 'Failed to fetch' ? err.message + ' ' : 'No pudimos enviar el formulario. ') + 'Puedes enviarlo por WhatsApp: ', fallbackWa || 'https://wa.me/' + WA_NUMBER, 'Abrir WhatsApp');
      })
      .then(function () {
        if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
      });
  }

  // ---- 6. Cotizador "Construye tu proyecto" ----
  var calcContainer = document.getElementById('interactive-calc');
  if (calcContainer) {
    var selectedService = 'web';
    var selectedScope = '';
    var serviceBasePrices = {
      'web': { name: 'Página Web Profesional', price: 149 },
      'ecommerce': { name: 'Tienda Online E-commerce', price: 290 },
      'sistema': { name: 'Sistema Gestor Empresarial (ERP)', price: 800 },
      'app': { name: 'Software / App a Medida', price: 800 }
    };

    var typeChips = calcContainer.querySelectorAll('[data-calc-type]');
    var scopeChips = calcContainer.querySelectorAll('[data-calc-scope]');
    var addonChips = calcContainer.querySelectorAll('[data-calc-addon]');
    var totalAmountEl = document.getElementById('calc-total-val');
    var originalAmountEl = document.getElementById('calc-original-val');
    var calcWspBtn = document.getElementById('calc-wsp-btn');
    var calcSummaryText = document.getElementById('calc-summary-details');
    var sumService = document.getElementById('calc-sum-service');
    var sumScope = document.getElementById('calc-sum-scope');
    var sumAddons = document.getElementById('calc-sum-addons');
    var progressEl = calcContainer.querySelector('.calc-progress');
    var progressLabel = document.getElementById('calc-progress-label');
    var stepItems = calcContainer.querySelectorAll('.calc-step-item');
    var touched = { service: true, scope: false, addons: false };
    var lastTotal = null;
    var calcState = {};

    var updateProgress = function () {
      // 01 servicio, 02 tipo, 03 funcionalidades, 04 presupuesto, 05 resumen, 06 solicitar
      var done = 1 + (touched.scope ? 1 : 0) + (touched.addons ? 1 : 0);
      if (touched.scope && touched.addons) done = 5;
      stepItems.forEach(function (item, i) {
        item.classList.toggle('active', i < done);
      });
      if (progressEl) progressEl.style.setProperty('--progress', Math.round((done / 6) * 100) + '%');
      if (progressLabel) progressLabel.textContent = done + ' / 6';
    };

    var updateCalc = function () {
      var currentConfig = serviceBasePrices[selectedService] || serviceBasePrices.web;
      var base = currentConfig.price;
      var addonsTotal = 0;
      var addonsNames = [];

      addonChips.forEach(function (chip) {
        var key = chip.getAttribute('data-calc-addon');
        var price = parseInt(chip.getAttribute('data-price'), 10) || 0;
        var isActive = chip.classList.contains('active');
        chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        if (isActive) {
          addonsTotal += price;
          var labelEl = chip.querySelector('.chip-title');
          addonsNames.push(labelEl ? labelEl.textContent.trim() : key);
        }
      });

      var total = base + addonsTotal;

      if (totalAmountEl) {
        totalAmountEl.textContent = '$' + total.toLocaleString('en-US');
        if (lastTotal !== null && lastTotal !== total && !prefersReducedMotion) {
          totalAmountEl.classList.remove('is-bumping');
          void totalAmountEl.offsetWidth;
          totalAmountEl.classList.add('is-bumping');
        }
        lastTotal = total;
      }
      if (originalAmountEl) originalAmountEl.textContent = 'Base desde $' + base + ' + funcionalidades seleccionadas';
      calcState = { solucion: currentConfig.name, tipo: selectedScope, funcionalidades: addonsNames.join(', '), total: '$' + total + ' USD (desde)' };

      var summaryMsg = currentConfig.name;
      if (addonsNames.length > 0) summaryMsg += ' + ' + addonsNames.join(', ');
      if (calcSummaryText) calcSummaryText.textContent = summaryMsg;
      if (sumService) sumService.textContent = currentConfig.name;
      if (sumScope) sumScope.textContent = selectedScope || 'Por definir';
      if (sumAddons) sumAddons.textContent = addonsNames.length ? addonsNames.length + (addonsNames.length === 1 ? ' seleccionada' : ' seleccionadas') : 'Ninguna';

      if (calcWspBtn) {
        var text = 'Hola Vektra Systems, coticé en su sitio web la solución: ' + summaryMsg +
          (selectedScope ? ' (Tipo de proyecto: ' + selectedScope + ')' : '') +
          ' (Presupuesto estimado: desde $' + total + ' USD). Deseo coordinar el alcance técnico y tiempos de entrega.';
        calcWspBtn.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
      }
      updateProgress();
    };

    typeChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        typeChips.forEach(function (c) {
          c.classList.remove('active');
          c.setAttribute('aria-checked', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-checked', 'true');
        selectedService = chip.getAttribute('data-calc-type');
        touched.service = true;
        updateCalc();
      });
    });

    scopeChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        scopeChips.forEach(function (c) {
          c.classList.remove('active');
          c.setAttribute('aria-checked', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-checked', 'true');
        var label = chip.querySelector('.chip-title');
        selectedScope = label ? label.textContent.trim() : chip.getAttribute('data-calc-scope');
        touched.scope = true;
        updateCalc();
      });
    });

    addonChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chip.classList.toggle('active');
        touched.addons = true;
        updateCalc();
      });
    });

    updateCalc();

    // Enviar el presupuesto por correo
    var calcEmailForm = document.getElementById('calcEmailForm');
    if (calcEmailForm) {
      calcEmailForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var emailInput = document.getElementById('calcEmail');
        var status = document.getElementById('calcEmailStatus');
        if (!emailInput.checkValidity() || !emailInput.value.trim()) {
          emailInput.reportValidity();
          return;
        }
        var payload = {
          email: emailInput.value.trim(),
          solucion: calcState.solucion,
          tipo: calcState.tipo,
          funcionalidades: calcState.funcionalidades,
          total: calcState.total,
          website: calcEmailForm.elements.website.value,
          page: location.pathname
        };
        submitJSON('/api/cotizacion', payload, calcEmailForm, status, function (res) {
          if (res.emailed) {
            setStatus(status, 'ok', 'Listo: te enviamos el presupuesto a ' + payload.email + '. Revisa también la carpeta de spam.');
          } else if (res.notified) {
            setStatus(status, 'ok', 'Recibido. Te enviaremos el presupuesto a ' + payload.email + ' en horario laboral.');
          } else {
            setStatus(status, 'warn', 'No pudimos enviarlo por correo en este momento. ', calcWspBtn && calcWspBtn.href);
          }
        });
      });
    }
  }

  // ---- 7. Filtros de portafolio (/portafolio) ----
  var portfolioFilters = document.querySelector('[data-filters]');
  if (portfolioFilters) {
    var filterBtns = portfolioFilters.querySelectorAll('[data-filter]');
    var cards = document.querySelectorAll('[data-category]');
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterBtns.forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        var filter = btn.getAttribute('data-filter');
        cards.forEach(function (card) {
          var cats = (card.getAttribute('data-category') || '').split(',');
          var match = filter === 'Todos' || cats.indexOf(filter) !== -1;
          card.classList.toggle('is-hidden', !match);
          if (match) {
            card.classList.add('is-visible');
          }
        });
      });
    });
  }

  // ---- 8. Filtro de planes (/planes) ----
  var planFilterBar = document.getElementById('planFilterBar');
  if (planFilterBar) {
    var planBtns = planFilterBar.querySelectorAll('[data-plan-filter]');
    var categories = document.querySelectorAll('.plan-category');
    planBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        planBtns.forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        var targetCat = btn.getAttribute('data-plan-filter');
        categories.forEach(function (cat) {
          var show = targetCat === 'todos' || cat.getAttribute('data-cat-id') === targetCat;
          cat.style.display = show ? '' : 'none';
          if (show) {
            cat.classList.add('is-visible');
            cat.querySelectorAll('[data-reveal-stagger]').forEach(function (g) { g.classList.add('is-visible'); });
          }
        });
      });
    });
  }

  // ---- 9. Formulario de contacto → servidor (WhatsApp como respaldo) ----
  var contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (typeof contactForm.reportValidity === 'function' && !contactForm.reportValidity()) return;
      var el = contactForm.elements;
      var v = function (name) { return ((el[name] || {}).value || '').trim(); };
      var data = {
        nombre: v('nombre'), empresa: v('empresa'), whatsapp: v('whatsapp'), email: v('email'),
        tipo: v('tipo'), presupuesto: v('presupuesto'), mensaje: v('mensaje'),
        website: v('website'), page: location.pathname
      };
      var waText = 'Hola Vektra Systems, envío mi solicitud de cotización:\n\n' +
        '• Nombre: ' + data.nombre + '\n' +
        (data.empresa ? '• Empresa: ' + data.empresa + '\n' : '') +
        '• WhatsApp / Tel: ' + data.whatsapp + '\n' +
        '• Email: ' + data.email + '\n' +
        '• Solución requerida: ' + data.tipo + '\n' +
        (data.presupuesto ? '• Presupuesto estimado: ' + data.presupuesto + '\n' : '') +
        '• Detalle del proyecto: ' + data.mensaje;
      var waUrl = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(waText);
      var status = document.getElementById('contactStatus');

      submitJSON('/api/contacto', data, contactForm, status, function (res) {
        if (res.notified) {
          contactForm.reset();
          setStatus(status, 'ok', '¡Gracias, ' + data.nombre.split(' ')[0] + '! Recibimos tu solicitud y te responderemos en menos de 2 horas hábiles. ¿Lo quieres más rápido? ', waUrl, 'Escríbenos por WhatsApp');
        } else {
          setStatus(status, 'warn', 'Recibimos tus datos. Para atenderte de inmediato, envíanos también la solicitud por WhatsApp: ', waUrl, 'Abrir WhatsApp');
        }
      }, waUrl);
    });
  }

  // ---- 10. Filtro del blog (/blog) ----
  var blogFilterBtns = document.querySelectorAll('.blog-filter-btn');
  var blogArticles = document.querySelectorAll('#blogArticlesGrid article[data-category]');
  if (blogFilterBtns.length > 0 && blogArticles.length > 0) {
    blogFilterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        blogFilterBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var targetCat = btn.getAttribute('data-filter');
        blogArticles.forEach(function (article) {
          var show = targetCat === 'all' || article.getAttribute('data-category') === targetCat;
          article.style.display = show ? '' : 'none';
          if (show) article.classList.add('is-visible');
        });
      });
    });
  }

  // ---- 11. Pestañas HUD (/productos) ----
  document.querySelectorAll('.hud-tab-strip').forEach(function (strip) {
    var tabs = strip.querySelectorAll('.hud-tab');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
      });
    });
  });

  // ---- 12. FAQ: solo una pregunta abierta por grupo ----
  document.querySelectorAll('.faq-list').forEach(function (list) {
    var items = list.querySelectorAll('details.faq-item');
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        items.forEach(function (other) {
          if (other !== item && other.open) other.open = false;
        });
      });
    });
  });

  // ---- 13. Spotlight en tarjetas bento (sigue el puntero) ----
  if (finePointer) {
    document.querySelectorAll('.bento-item').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  // ---- 14. Parallax sutil del ecosistema del hero ----
  var eco = document.querySelector('.eco');
  if (eco && finePointer && !prefersReducedMotion) {
    var heroEl = eco.closest('.hero') || eco;
    var ecoFrame = null;
    heroEl.addEventListener('pointermove', function (e) {
      if (ecoFrame) return;
      ecoFrame = requestAnimationFrame(function () {
        var r = heroEl.getBoundingClientRect();
        var x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        var y = ((e.clientY - r.top) / r.height - 0.5) * 2;
        eco.style.setProperty('--px', (x * -8).toFixed(2));
        eco.style.setProperty('--py', (y * -6).toFixed(2));
        ecoFrame = null;
      });
    });
    heroEl.addEventListener('pointerleave', function () {
      eco.style.setProperty('--px', 0);
      eco.style.setProperty('--py', 0);
    });
  }

  // ---- 16. Auditoría web gratuita (/auditoria-web) ----
  var auditForm = document.getElementById('auditForm');
  if (auditForm) {
    var auditLoading = document.getElementById('auditLoading');
    var auditLoadingStep = document.getElementById('auditLoadingStep');
    var auditError = document.getElementById('auditError');
    var auditResults = document.getElementById('auditResults');
    var auditSteps = [
      'Cargando la página como lo haría un visitante',
      'Midiendo cuánto tarda en verse el contenido',
      'Revisando el SEO y la accesibilidad',
      'Buscando qué se puede mejorar'
    ];
    var gradeOf = function (n) { return n >= 90 ? 'good' : n >= 50 ? 'avg' : 'bad'; };

    var params = new URLSearchParams(location.search);
    if (params.get('url')) document.getElementById('auditUrl').value = params.get('url');

    auditForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('auditUrl');
      var url = input.value.trim();
      if (!url) { input.focus(); return; }
      var strategy = auditForm.querySelector('input[name="strategy"]:checked').value;
      var btn = auditForm.querySelector('[type="submit"]');

      btn.disabled = true;
      auditError.hidden = true;
      auditResults.hidden = true;
      auditLoading.hidden = false;
      var stepIndex = 0;
      auditLoadingStep.textContent = auditSteps[0];
      var stepTimer = setInterval(function () {
        stepIndex = Math.min(stepIndex + 1, auditSteps.length - 1);
        auditLoadingStep.textContent = auditSteps[stepIndex];
      }, 7000);

      fetch('/api/auditoria?url=' + encodeURIComponent(url) + '&strategy=' + strategy)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data.ok) throw new Error(data.error || 'No pudimos analizar el sitio.');
          renderAudit(data);
          try { history.replaceState(null, '', '?url=' + encodeURIComponent(url)); } catch (err) { /* sin historial */ }
        })
        .catch(function (err) {
          auditError.textContent = err.message && err.message !== 'Failed to fetch' ? err.message : 'No pudimos conectar con el servicio. Intenta de nuevo.';
          auditError.hidden = false;
        })
        .then(function () {
          clearInterval(stepTimer);
          auditLoading.hidden = true;
          btn.disabled = false;
        });
    });

    var renderAudit = function (data) {
      document.getElementById('auditResultUrl').textContent = data.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
      document.getElementById('auditResultDevice').textContent = 'Análisis en ' + (data.strategy === 'desktop' ? 'computadora' : 'celular') + ' · Datos de Google PageSpeed Insights';

      Object.keys(data.scores).forEach(function (k) {
        var el = auditResults.querySelector('[data-score="' + k + '"]');
        var v = data.scores[k];
        if (!el) return;
        el.querySelector('b').textContent = v === null ? '–' : v;
        el.className = 'audit-score is-' + (v === null ? 'na' : gradeOf(v));
        el.style.setProperty('--val', v === null ? 0 : v);
      });

      Object.keys(data.metrics).forEach(function (k) {
        var el = auditResults.querySelector('[data-metric="' + k + '"]');
        var m = data.metrics[k];
        if (!el || !m) return;
        var dd = el.querySelector('dd');
        dd.textContent = m.value || '–';
        dd.className = 'is-' + (m.score === null ? 'na' : gradeOf(Math.round(m.score * 100)));
      });

      var opps = document.getElementById('auditOpps');
      opps.textContent = '';
      if (!data.opportunities.length) {
        var li = document.createElement('li');
        li.textContent = 'No encontramos mejoras importantes de velocidad. ¡Buen trabajo!';
        opps.appendChild(li);
      }
      data.opportunities.forEach(function (o) {
        var li = document.createElement('li');
        li.textContent = o.title;
        if (o.savings) {
          var small = document.createElement('small');
          small.textContent = ' ' + o.savings;
          li.appendChild(small);
        }
        opps.appendChild(li);
      });

      var perf = data.scores.performance;
      document.getElementById('auditVerdict').textContent =
        perf === null ? '¿Quieres que revisemos tu sitio?' :
        perf >= 90 ? 'Tu sitio está rápido. ¿Revisamos el resto?' :
        perf >= 50 ? 'Tu sitio puede ser bastante más rápido.' :
        'Tu sitio está perdiendo visitas por lentitud.';

      var s = data.scores;
      var msg = 'Hola Vektra Systems, hice la auditoría gratuita de ' + data.url +
        ' (' + (data.strategy === 'desktop' ? 'computadora' : 'celular') + '): velocidad ' + s.performance +
        ', SEO ' + s.seo + ', accesibilidad ' + s.accessibility + ', buenas prácticas ' + s.bestPractices +
        '. Quiero un diagnóstico y propuesta para mejorarla.';
      document.getElementById('auditWsp').href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);

      auditResults.hidden = false;
      auditResults.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    };
  }

  // ---- 17. Movimiento e interacción (v6) ----
  (function motionLayer() {
    var body = document.body;

    // 17a. Barra de progreso de lectura
    var progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    body.appendChild(progress);

    // 17b. Botón "volver arriba"
    var toTop = document.createElement('button');
    toTop.type = 'button';
    toTop.className = 'to-top';
    toTop.setAttribute('aria-label', 'Volver arriba');
    toTop.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
    body.appendChild(toTop);

    // 17c. Nav que se esconde al bajar y aparece al subir
    var navEl = document.querySelector('.nav');
    var lastY = window.scrollY;
    var ticking = false;
    var onScroll = function () {
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      toTop.classList.toggle('is-visible', y > 900);
      if (navEl && !body.classList.contains('menu-open')) {
        var hide = y > 320 && y > lastY + 4;
        var show = y < lastY - 4 || y <= 320;
        if (hide) body.classList.add('nav-hidden');
        else if (show) body.classList.remove('nav-hidden');
      }
      lastY = y;
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    // 17d. Brillo que sigue al puntero en tarjetas
    if (finePointer) {
      var spotSel = '.work-card, .blog-card, .plan-mini, .product-teaser, .testimonial-card, .service-card, .case-card, .proof-founder, .needs-card, .related-card, .audit-score, .blog-featured, .contact-channel-card, .pv2-module, .pv2-pick, .pf-card';
      document.querySelectorAll(spotSel).forEach(function (card) {
        if (card.querySelector(':scope > .spot')) return;
        var spot = document.createElement('span');
        spot.className = 'spot';
        spot.setAttribute('aria-hidden', 'true');
        card.classList.add('spot-host');
        card.appendChild(spot);
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
      });
    }

    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

    // 17e. Contadores animados en cifras
    var counters = document.querySelectorAll('.stats-band strong, .hero-stats strong');
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countIO.unobserve(entry.target);
        var el = entry.target;
        var m = el.textContent.trim().match(/^(\D*)(\d+)(.*)$/);
        if (!m) return;
        var target = parseInt(m[2], 10);
        var start = null;
        var dur = 1100 + Math.min(target, 100) * 4;
        var step = function (t) {
          if (start === null) start = t;
          var p = Math.min(1, (t - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = m[1] + Math.round(target * eased) + m[3];
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) {
      if (/^\D*\d+/.test(el.textContent.trim())) countIO.observe(el);
    });

    // 17f. Títulos que aparecen palabra por palabra
    var splitWords = function (node, counter) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span');
            w.className = 'w';
            w.style.setProperty('--w', counter.i++);
            w.textContent = part;
            frag.appendChild(w);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          var cs = window.getComputedStyle(child);
          if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') {
            // Texto con degradado: se anima como bloque para no romper el recorte
            child.classList.add('w');
            child.style.setProperty('--w', counter.i++);
          } else {
            splitWords(child, counter);
          }
        }
      });
    };
    var titles = document.querySelectorAll('main .section-title, .final-cta-title');
    var titleIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        titleIO.unobserve(entry.target);
      });
    }, { threshold: 0.3, rootMargin: '0px 0px -6% 0px' });
    titles.forEach(function (t) {
      if (t.closest('.hero')) return;
      t.setAttribute('aria-label', t.textContent.replace(/\s+/g, ' ').trim());
      splitWords(t, { i: 0 });
      t.querySelectorAll('.w').forEach(function (w) { w.setAttribute('aria-hidden', 'true'); });
      t.classList.add('split-title');
      titleIO.observe(t);
    });

    // 17g. Resaltar la sección activa en índices (artículos y productos)
    var spyLinks = document.querySelectorAll('.post-toc a[href^="#"], .product-subnav a[href^="#"]');
    if (spyLinks.length) {
      var map = {};
      spyLinks.forEach(function (a) {
        var target = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
        if (target) map[target.id] = (map[target.id] || []).concat(a);
      });
      var spyIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          spyLinks.forEach(function (a) { a.classList.remove('is-active'); });
          (map[entry.target.id] || []).forEach(function (a) { a.classList.add('is-active'); });
        });
      }, { rootMargin: '-35% 0px -55% 0px' });
      Object.keys(map).forEach(function (id) { spyIO.observe(document.getElementById(id)); });
    }
  })();

  // ---- 15. Reveal al hacer scroll + línea de tiempo del proceso ----
  var revealEls = document.querySelectorAll('[data-reveal], [data-reveal-stagger]');
  document.querySelectorAll('[data-reveal-stagger]').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.style.setProperty('--stagger', i);
    });
  });

  var timeline = document.querySelector('.process-timeline');

  if (!('IntersectionObserver' in window) || prefersReducedMotion) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    if (timeline) {
      timeline.style.setProperty('--line', 1);
      timeline.querySelectorAll('.process-step').forEach(function (s) { s.classList.add('is-lit'); });
    }
    return;
  }

  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  whenLoaderDone(function () {
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  });

  if (timeline) {
    var steps = timeline.querySelectorAll('.process-step');
    new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        timeline.style.setProperty('--line', 1);
        steps.forEach(function (s, i) {
          setTimeout(function () { s.classList.add('is-lit'); }, 250 + i * 280);
        });
        obs.disconnect();
      });
    }, { threshold: 0.35 }).observe(timeline);
  }
})();
