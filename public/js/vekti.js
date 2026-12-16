/* ==========================================================================
   VEKTI — asistente virtual de Vektra Systems
   Responde preguntas frecuentes con una base de conocimiento local (sin API
   ni costos), guía una mini cotización y pasa la conversación a WhatsApp.
   - Abre desde cualquier elemento con [data-vekti-open]
   - Pregunta directa con [data-vekti-ask="¿Cuánto cuesta una web?"]
   ========================================================================== */
(function () {
  'use strict';

  var WA = '593968756290';
  var WA_HUMAN = '096 875 6290';
  var STORE = 'vekti:v1';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var waLink = function (text) {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
  };

  // ---------------------------------------------------------------------
  // 1. Base de conocimiento
  //    keys: palabras o frases (sin tildes) que activan la respuesta.
  //    a:    respuesta (HTML propio, nunca texto del usuario).
  //    chips: siguientes preguntas sugeridas [texto, id de intención].
  //    links: botones [texto, url].
  // ---------------------------------------------------------------------
  var MENU = [
    ['💰 Precios', 'precios'],
    ['🌐 Página web', 'web'],
    ['🛒 Tienda online', 'tienda'],
    ['⚙️ Sistemas / ERP', 'sistemas'],
    ['🤖 Automatización e IA', 'ia'],
    ['📝 Cotizar mi proyecto', 'cotizar'],
    ['❓ Más preguntas', 'mas']
  ];

  var INTENTS = {
    hola: {
      keys: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'que tal', 'hey', 'saludos', 'ola'],
      a: '¡Hola! 👋 Soy <b>Vekti</b>, el asistente de Vektra Systems. ¿En qué te ayudo hoy?',
      chips: MENU
    },
    quien: {
      keys: ['quien eres', 'eres un robot', 'eres una ia', 'eres humano', 'como te llamas', 'tu nombre', 'vekti', 'bot'],
      a: 'Soy <b>Vekti</b> 🤖, el robot de Vektra Systems. Respondo dudas rápidas las 24 horas. Para propuestas y precios cerrados te paso con el <b>Ing. Justin Lucero</b> y su equipo por WhatsApp.',
      chips: MENU
    },
    precios: {
      keys: ['*precio', '*precios', '*costo', '*cuesta', 'cuanto vale', '*valor', 'tarifa', '*plan', '*planes', 'presupuesto', 'inversion', '*cobran', 'lista de precios'],
      a: 'Trabajamos con <b>pago único</b>, sin mensualidades obligatorias:<ul>' +
        '<li>Página web: <b>desde $149</b> (Web Inicial)</li>' +
        '<li>Landing page para anuncios: <b>$179</b></li>' +
        '<li>Web corporativa con SEO: <b>$249</b> (Web Profesional)</li>' +
        '<li>Tienda online: <b>$290 – $690</b>, según el número de productos</li>' +
        '<li>Software o ERP a medida: <b>desde $800</b></li>' +
        '<li>Sistemas para clínicas, talleres u ópticas: licencia <b>desde $790</b></li></ul>' +
        'Los planes web incluyen dominio, hosting y SSL el primer año.',
      links: [['Ver todos los planes', '/planes'], ['Calcular mi presupuesto', '/cotizador']],
      chips: [['¿Cuánto tarda?', 'tiempos'], ['Formas de pago', 'pagos'], ['📝 Cotizar mi proyecto', 'cotizar']]
    },
    web: {
      keys: ['pagina web', 'paginas web', 'sitio web', '*pagina', '*sitio', 'web corporativa', 'diseno web', 'web para mi negocio', 'una web'],
      a: 'Diseñamos webs <b>a medida, sin plantillas</b>, rápidas y listas para Google:<ul>' +
        '<li><b>Web Inicial — $149</b>: tu primera web en 5 días hábiles</li>' +
        '<li><b>Landing para Anuncios — $179</b>: para campañas de Meta o Google Ads</li>' +
        '<li><b>Web Profesional — $249</b>: la más elegida, hasta 5 secciones + SEO</li></ul>' +
        'Todas con dominio, hosting, SSL y botón de WhatsApp.',
      links: [['Diseño web', '/diseno-web'], ['Ver planes', '/planes']],
      chips: [['Ver ejemplos', 'portafolio'], ['¿Dominio incluido?', 'hosting'], ['📝 Cotizar', 'cotizar']]
    },
    tienda: {
      keys: ['tienda', 'ecommerce', 'e commerce', 'vender online', 'vender por internet', 'carrito', 'catalogo', 'productos online', 'woocommerce', 'cuantos productos'],
      a: 'Creamos tiendas online con pagos locales (<b>PayPhone, Kushki, Datafast</b>), Stripe y transferencias:<ul>' +
        '<li><b>Tienda Inicial — $290</b>: hasta 30 productos con variantes</li>' +
        '<li><b>Tienda Pro — $450</b>: hasta 150 productos con filtros y SEO</li>' +
        '<li><b>Tienda Avanzada — $690</b>: más de 300 productos, envíos y módulos a medida</li></ul>' +
        'Tú administras productos, precios y stock desde tu propio panel.',
      links: [['Tiendas online', '/ecommerce'], ['Comparar pasarelas', '/blog/payphone-vs-kushki-vs-deuna']],
      chips: [['¿Cuánto tarda?', 'tiempos'], ['Ver ejemplos', 'portafolio'], ['📝 Cotizar', 'cotizar']]
    },
    sistemas: {
      keys: ['erp', 'sistema', 'sistemas', 'software', 'inventario', 'contabilidad', 'crm', 'gestion', 'a medida', 'odoo', 'punto de venta'],
      a: 'Desarrollamos <b>sistemas a medida</b>: inventario, facturación electrónica SRI, clientes, cuentas por cobrar, reportes y roles por usuario. 100% en la nube y <b>el código es tuyo</b>.<br><br>Los proyectos a medida parten de <b>$800</b> y se entregan en 15 a 30 días hábiles, con avances cada semana.',
      links: [['Sistemas empresariales', '/sistemas-empresariales'], ['Software a medida', '/software-a-medida']],
      chips: [['Sistemas listos para usar', 'productos'], ['Formas de pago', 'pagos'], ['📝 Cotizar', 'cotizar']]
    },
    productos: {
      keys: ['clinica', 'odontologia', 'odontologo', 'dentista', 'dental', 'consultorio', 'taller', 'mecanico', 'mecanica', 'optica', 'lentes', 'llave en mano', 'listo para usar', 'licencia'],
      a: 'Tenemos sistemas <b>listos para operar</b> para:<ul>' +
        '<li>🦷 <b>Odontología</b>: odontograma, historia clínica y citas con recordatorio por WhatsApp</li>' +
        '<li>🔧 <b>Talleres mecánicos</b>: órdenes con fotos, historial por placa, repuestos y caja</li>' +
        '<li>👓 <b>Ópticas</b>: recetas, órdenes al laboratorio, ventas e inventario</li></ul>' +
        'Licencia de pago único: <b>odontología $790</b>, <b>talleres $890</b> y <b>ópticas $890</b> (varias sedes: $1,190 – $1,290). Sin mensualidades, con usuarios ilimitados. Lo instalamos en 48–72 horas y te hacemos una demo de 20 minutos por Google Meet.',
      links: [['Ver los sistemas', '/productos']],
      chips: [['Quiero una demo', 'humano'], ['Precios', 'precios']]
    },
    ia: {
      keys: ['automatizacion', 'automatizar', 'automatico', 'ia', 'inteligencia artificial', 'chatbot', 'bot de whatsapp', 'n8n', 'whatsapp api', 'respuestas automaticas', 'asistente'],
      a: 'Automatizamos tareas repetitivas con <b>n8n, WhatsApp API e IA</b>: bots que responden 24/7 (como yo 😄), avisos automáticos de pedidos, sincronización con Google Sheets o tu CRM y reportes que llegan solos.',
      links: [['Automatización e IA', '/automatizaciones'], ['Leer: WhatsApp + n8n', '/blog/automatizar-whatsapp-business-n8n-ia']],
      chips: [['📝 Cotizar', 'cotizar'], ['Hablar con un asesor', 'humano']]
    },
    apps: {
      keys: ['app', 'aplicacion', 'aplicaciones', 'app movil', 'aplicacion movil', 'saas', 'plataforma', 'android', 'ios'],
      a: 'Construimos <b>aplicaciones web y plataformas SaaS</b> con React, Node.js y bases de datos escalables. Funcionan en celular, tablet y PC sin instalar nada, y se pueden conectar con pagos, WhatsApp o tu facturación.',
      links: [['Aplicaciones web', '/aplicaciones']],
      chips: [['Precios', 'precios'], ['📝 Cotizar', 'cotizar']]
    },
    tiempos: {
      keys: ['cuanto tarda', 'cuanto tiempo', 'tiempo', 'tarda', 'demora', 'dias', 'entrega', 'plazo', 'rapido', 'urgente', 'cuando estaria'],
      a: 'Tiempos aproximados (días hábiles):<ul>' +
        '<li>Landing o web inicial: <b>4 a 5 días</b></li>' +
        '<li>Web corporativa completa: <b>7 a 12 días</b></li>' +
        '<li>Tienda online o sistema a medida: <b>15 a 30 días</b></li></ul>' +
        '¿Tienes una fecha límite? Cuéntanos y lo planificamos.',
      chips: [['📝 Cotizar', 'cotizar'], ['Precios', 'precios']]
    },
    hosting: {
      keys: ['hosting', 'dominio', 'alojamiento', 'servidor', 'ssl', 'https', '.com'],
      a: 'Sí ✅. Los planes incluyen <b>dominio, hosting rápido y certificado SSL durante el primer año</b>. Antes de que se cumpla el año te avisamos con tiempo el valor de la renovación.',
      chips: [['Precios', 'precios'], ['Mantenimiento', 'mantenimiento']]
    },
    pagos: {
      keys: ['pago', 'pagar', 'forma de pago', 'formas de pago', 'transferencia', 'tarjeta', 'credito', 'debito', 'deposito', 'pichincha', 'produbanco', 'anticipo', 'cuotas'],
      a: 'Aceptamos <b>transferencias</b> (Banco Pichincha, Banco de Guayaquil, Produbanco), <b>tarjetas de crédito y débito</b> mediante pasarela segura y <b>pagos internacionales</b> si estás fuera de Ecuador. Las condiciones de cada proyecto (anticipo y saldo) se acuerdan en la propuesta.',
      chips: [['📝 Cotizar', 'cotizar'], ['Hablar con un asesor', 'humano']]
    },
    ubicacion: {
      keys: ['donde', 'ubicados', 'ubicacion', 'direccion', 'oficina', 'cuenca', 'quito', 'guayaquil', 'ecuador', 'estados unidos', 'usa', 'remoto', 'otra ciudad', 'otro pais'],
      a: 'Estamos en <b>Cuenca, Ecuador</b> 🇪🇨 y trabajamos de forma <b>100% remota</b> con clientes en Quito, Guayaquil, todo el país, Latinoamérica y Estados Unidos, con videollamadas y soporte por WhatsApp.',
      links: [['Cuenca', '/diseno-web-cuenca'], ['Quito', '/diseno-web-quito'], ['Guayaquil', '/diseno-web-guayaquil'], ['EE.UU.', '/desarrollo-web-estados-unidos']],
      chips: [['Horario de atención', 'horario'], ['📝 Cotizar', 'cotizar']]
    },
    horario: {
      keys: ['horario', 'hora', 'atienden', 'abierto', 'abren', 'cierran', 'sabado', 'domingo', 'fin de semana'],
      a: '🕒 Atendemos de <b>lunes a viernes de 8:30 a 18:30</b> y <b>sábados de 9:00 a 13:00</b>. Yo estoy disponible siempre, y si escribes fuera de ese horario el equipo te responde a primera hora.',
      chips: [['Hablar con un asesor', 'humano']]
    },
    seo: {
      keys: ['seo', 'google', 'posicionamiento', 'posicionar', 'aparecer', 'buscadores', 'primeros lugares', 'trafico', 'visitas', 'google maps', 'google business'],
      a: 'Hacemos <b>SEO técnico y local</b> para aparecer en Google cuando buscan tu servicio en tu ciudad: velocidad, datos estructurados, contenido y Google Business. 🎁 Puedes hacer una <b>auditoría gratis</b> de tu web ahora mismo.',
      links: [['Auditoría web gratis', '/auditoria-web'], ['Servicio SEO', '/seo']],
      chips: [['Mi web es lenta / vieja', 'rediseno']]
    },
    rediseno: {
      keys: ['rediseno', 'redisenar', 'mi web', 'ya tengo web', 'ya tengo pagina', 'web vieja', 'actualizar', 'modernizar', 'lenta', 'no funciona', 'hackeada', 'vieja', 'antigua', 'desactualizada', 'fea', 'mejorar mi'],
      a: 'Si ya tienes web y se ve antigua, carga lento o no trae clientes, la <b>rediseñamos</b> conservando tu dominio y tu posicionamiento. Empieza con la auditoría gratuita para ver su puntaje en Google.',
      links: [['Rediseño web', '/rediseno-web'], ['Auditoría gratis', '/auditoria-web']],
      chips: [['Mantenimiento', 'mantenimiento'], ['📝 Cotizar', 'cotizar']]
    },
    mantenimiento: {
      keys: ['mantenimiento', 'soporte', 'actualizaciones', 'respaldo', 'backup', 'seguridad', 'despues de entregar', 'cambios'],
      a: 'Todos los proyectos incluyen <b>garantía por escrito y soporte post-entrega</b>; los planes de tienda más completos llevan hasta 12 meses de soporte. Además, te capacitamos para que cambies textos, fotos y productos tú mismo.',
      links: [['Mantenimiento web', '/mantenimiento-web']],
      chips: [['Precios', 'precios'], ['Hablar con un asesor', 'humano']]
    },
    portafolio: {
      keys: ['ejemplo', 'ejemplos', 'portafolio', 'proyectos', 'trabajos', 'clientes', 'casos', 'referencias', 'han hecho'],
      a: 'Algunos proyectos en producción: <b>Martial Arts Ecuador</b> (tienda oficial Adidas Combat), <b>Andes Home</b>, <b>Cuencasa</b>, <b>Ravensport</b>, <b>Muebleka</b> y más. Puedes visitarlos en vivo 👇',
      links: [['Ver portafolio', '/portafolio']],
      chips: [['📝 Cotizar', 'cotizar'], ['Precios', 'precios']]
    },
    humano: {
      keys: ['asesor', 'humano', 'persona', 'hablar con alguien', 'llamar', 'llamada', 'telefono', 'numero', 'celular de contacto', 'whatsapp', 'contacto', 'contactar', 'correo', 'email'],
      a: '¡Claro! Te atiende el equipo de Vektra 🙌<br>📱 WhatsApp: <b>' + WA_HUMAN + '</b><br>✉️ info@vektrasystems.com<br>Normalmente respondemos en menos de 2 horas hábiles.',
      wa: 'Hola Vektra Systems, vengo de la web y quiero hablar con un asesor.',
      links: [['Formulario de contacto', '/contacto']],
      chips: [['📞 Que me contacten', 'lead']]
    },
    economico: {
      keys: ['mas barato', 'mas economico', 'poco presupuesto', 'bajo presupuesto', 'lo minimo', 'plan basico', 'empezar', 'emprendimiento', 'emprendedor', 'no tengo mucho'],
      a: 'Para empezar, la <b>Web Inicial cuesta $149</b> (pago único): web con diseño propio, dominio .com, hosting y SSL por 1 año, formulario y botón de WhatsApp. Se entrega en <b>5 días hábiles</b>. 🚀',
      links: [['Ver planes básicos', '/planes']],
      chips: [['¿Qué incluye una web?', 'incluye'], ['📝 Cotizar', 'cotizar']]
    },
    recomendado: {
      keys: ['recomiendas', 'recomendado', 'mas elegido', 'mas vendido', 'mejor plan', 'cual plan', 'que plan', 'cual me conviene', 'que me conviene'],
      a: 'Depende de tu objetivo 😉:<ul><li>Solo presencia y contacto → <b>Web Profesional $249</b>, la más elegida (5 secciones + SEO)</li><li>Anuncios en Meta/Google → <b>Landing para Anuncios $179</b></li><li>Vender en línea → tienda desde <b>$290</b></li><li>Organizar tu operación → <b>sistema a medida</b> desde $800</li></ul>',
      chips: [['📝 Cotizar mi proyecto', 'cotizar'], ['Precios', 'precios']]
    },
    landing: {
      keys: ['landing', 'landing page', 'pagina de aterrizaje', 'anuncios', 'publicidad', 'facebook ads', 'google ads', 'meta ads', 'campana', 'pixel'],
      a: 'La <b>Landing para Anuncios cuesta $179</b> y se entrega en <b>4 días hábiles</b>: estructura pensada para convertir, formulario con captura de prospectos e integración de píxeles de Meta y Google para medir tus anuncios. 🎯',
      links: [['Ver planes', '/planes']],
      chips: [['📝 Cotizar', 'cotizar'], ['¿Cuánto tarda?', 'tiempos']]
    },
    incluye: {
      keys: ['que incluye', 'incluido', 'incluida', 'viene con', 'que trae', 'que tiene la web'],
      a: 'Todas nuestras webs incluyen ✅:<ul><li>Diseño propio, <b>sin plantillas</b></li><li>Dominio, hosting y SSL el primer año</li><li>Adaptada a celular</li><li>Formulario y botón de WhatsApp</li><li>Panel para editar y capacitación</li><li><b>100% propiedad del código</b></li></ul>Los planes más completos suman SEO, galerías, tienda y módulos a medida.',
      links: [['Comparar planes', '/planes']],
      chips: [['Precios', 'precios'], ['📝 Cotizar', 'cotizar']]
    },
    editar: {
      keys: ['editar', 'modificar yo', 'cambiar yo', 'actualizar yo', 'por mi cuenta', 'autoadministrable', 'autogestionable', 'panel', 'administrar', 'capacitacion', 'no se de tecnologia', 'no se programar'],
      a: '¡Sí! Te entregamos un <b>panel administrativo sencillo</b> y una <b>capacitación grabada</b> para que cambies textos, fotos, precios y productos tú mismo, sin depender de un programador. 🙌',
      chips: [['Mantenimiento', 'mantenimiento'], ['📝 Cotizar', 'cotizar']]
    },
    movil: {
      keys: ['celular', 'responsive', 'se ve en el celular', 'telefono movil', 'tablet', 'adaptable', 'mobile'],
      a: 'Sí 📱. Diseñamos <b>primero para celular</b> (mobile first), porque es donde la mayoría de tus clientes te va a visitar. Tu web se adapta a celulares, tablets y computadoras.',
      chips: [['Velocidad de la web', 'velocidad'], ['Precios', 'precios']]
    },
    velocidad: {
      keys: ['velocidad', 'rapida', 'carga rapido', 'cargue rapido', 'rendimiento', 'core web vitals', 'pagespeed'],
      a: 'Construimos webs <b>ultrarrápidas</b> optimizadas con Core Web Vitals, lo que mejora tu posición en Google y tus ventas. ⚡ ¿Ya tienes web? Mide su velocidad gratis con nuestra auditoría.',
      links: [['Auditoría gratis', '/auditoria-web']],
      chips: [['SEO / Google', 'seo']]
    },
    proceso: {
      keys: ['proceso', 'como trabajan', 'pasos', 'como funciona', 'metodologia', 'como empezamos', 'que necesito para empezar'],
      a: 'Así trabajamos 🛠️:<ul><li><b>1. Diagnóstico</b>: conversamos, definimos el alcance y te damos una cotización fija.</li><li><b>2. Diseño</b>: creamos las pantallas en Figma y las apruebas.</li><li><b>3. Desarrollo y entrega</b>: programamos, probamos y publicamos con SSL activo.</li></ul>Recibes avances durante todo el proyecto.',
      links: [['Ver el proceso', '/proceso']],
      chips: [['¿Cuánto tarda?', 'tiempos'], ['📝 Cotizar', 'cotizar']]
    },
    codigo: {
      keys: ['propiedad', 'codigo', 'es mio', 'sera mio', 'dueno', 'plantilla', 'plantillas', 'wix', 'template'],
      a: 'Trabajamos con <b>100% código propio y 0% plantillas comerciales</b>. Al terminar, <b>la web o el sistema es tuyo</b>: tu dominio, tu contenido y tu código, sin ataduras. 🔐',
      chips: [['WordPress vs a medida', 'wordpress'], ['Precios', 'precios']]
    },
    wordpress: {
      keys: ['wordpress', 'a medida o', 'vs', 'diferencia'],
      a: 'Usamos WordPress/WooCommerce cuando conviene (por ejemplo en algunas tiendas) y <b>código a medida</b> cuando necesitas velocidad, seguridad o funciones especiales. Te explicamos las diferencias en esta guía 👇',
      links: [['WordPress vs código a medida', '/blog/wordpress-vs-codigo-a-medida']],
      chips: [['📝 Cotizar', 'cotizar']]
    },
    comision: {
      keys: ['comision', 'comisiones', 'porcentaje de ventas', 'cobran por venta'],
      a: '<b>No cobramos comisiones</b> sobre tus ventas. 💸 Las únicas comisiones son las de la pasarela de pago que elijas (PayPhone, Kushki, Datafast o Stripe), y esas las cobra la pasarela, no nosotros.',
      chips: [['Pasarelas de pago', 'pasarelas'], ['Tienda online', 'tienda']]
    },
    mensualidad: {
      keys: ['mensualidad', 'mensual', 'cada mes', 'suscripcion', 'pago unico', 'pagos mensuales'],
      a: 'Nuestros planes son de <b>pago único</b>, sin mensualidades obligatorias. 👍 Desde el segundo año solo renuevas el dominio y el hosting (te avisamos el valor con anticipación). El mantenimiento mensual es opcional.',
      chips: [['Renovación', 'renovacion'], ['Mantenimiento', 'mantenimiento']]
    },
    renovacion: {
      keys: ['renovacion', 'renovar', 'segundo ano', 'despues del primer ano', 'despues de un ano', 'anual'],
      a: 'El primer año de dominio, hosting y SSL va incluido. 📅 Antes de que se cumpla el año <b>te avisamos con anticipación</b> el valor de la renovación anual, para que no haya sorpresas.',
      chips: [['Hablar con un asesor', 'humano']]
    },
    sri: {
      keys: ['sri', 'factura electronica', 'facturacion electronica', 'facturacion', 'facturar', 'comprobantes'],
      a: 'Sí 🧾. Nuestros sistemas y ERP incluyen <b>facturación electrónica SRI</b>. Los sistemas listos para <b>odontología</b> y <b>talleres</b> ya traen facturación electrónica en su licencia (desde <b>$790</b>), y el de <b>ópticas</b> importa tus comprobantes del SRI.',
      links: [['Sistemas empresariales', '/sistemas-empresariales'], ['Sistemas listos', '/productos']],
      chips: [['📝 Cotizar', 'cotizar']]
    },
    pasarelas: {
      keys: ['pasarela', 'pasarelas', 'payphone', 'kushki', 'datafast', 'stripe', 'paypal', 'deuna', 'cobrar con tarjeta', 'pagos en linea'],
      a: 'Integramos <b>PayPhone, Kushki, Datafast y Stripe</b>, además de transferencias. 💳 Si no sabes cuál elegir, aquí comparamos las opciones para Ecuador:',
      links: [['Comparar pasarelas', '/blog/payphone-vs-kushki-vs-deuna'], ['Tiendas online', '/ecommerce']],
      chips: [['¿Cobran comisión?', 'comision']]
    },
    envios: {
      keys: ['envio', 'envios', 'delivery', 'despacho', 'costo de envio'],
      a: 'El <b>cálculo de envíos</b> viene en la <b>Tienda Avanzada ($690)</b>, junto con varias pasarelas de pago y módulos a medida. 📦',
      links: [['Ver planes', '/planes']],
      chips: [['Tienda online', 'tienda'], ['📝 Cotizar', 'cotizar']]
    },
    garantia: {
      keys: ['garantia', 'garantizan', 'contrato', 'por escrito', 'si no me gusta', 'confianza', 'seguro'],
      a: 'Trabajamos con <b>garantía por contrato</b> y especificaciones claras: sabes exactamente qué recibes, en qué plazo y por cuánto. Además tienes soporte directo con los mismos ingenieros que construyeron tu proyecto. 🤝',
      chips: [['Ver ejemplos', 'portafolio'], ['Proceso de trabajo', 'proceso']]
    },
    nosotros: {
      keys: ['nosotros', 'quienes son', 'empresa', 'experiencia', 'justin', 'lucero', 'fundador', 'ceo', 'equipo', 'confiables'],
      a: 'Vektra Systems es una empresa de ingeniería de software de <b>Cuenca, Ecuador</b>, dirigida por el <b>Ing. Justin Lucero</b> (CEO). Tenemos <b>14 proyectos en producción</b>, 3 sistemas propios listos para operar y clientes en Ecuador, Latinoamérica y EE.UU. 💙',
      links: [['Conócenos', '/nosotros'], ['Portafolio', '/portafolio']],
      chips: [['Garantía', 'garantia']]
    },
    bilingue: {
      keys: ['ingles', 'bilingue', 'english', 'otro idioma', 'idiomas', 'traduccion'],
      a: 'Sí 🌎. Construimos <b>sitios bilingües</b> (español e inglés) con su propio SEO para cada idioma. También atendemos empresas en Estados Unidos.',
      links: [['Web para EE.UU.', '/desarrollo-web-estados-unidos']],
      chips: [['📝 Cotizar', 'cotizar']]
    },
    auditoria: {
      keys: ['auditoria', 'analizar mi web', 'revisar mi web', 'diagnostico', 'gratis', 'gratuito', 'sin costo'],
      a: 'Puedes analizar tu web <b>gratis</b> ahora mismo 🎁: te mostramos su puntaje de velocidad, SEO y accesibilidad según Google. El diagnóstico técnico de tu proyecto también es sin costo.',
      links: [['Hacer auditoría gratis', '/auditoria-web']],
      chips: [['Rediseño web', 'rediseno']]
    },
    demo: {
      keys: ['demo', 'demostracion', 'probar el sistema', 'ver el sistema', 'prueba gratis'],
      a: 'Claro 👀. Hacemos una <b>demo en vivo de 20 minutos por Google Meet</b> para que veas el sistema funcionando con tu equipo. Déjame tus datos y la agendamos:',
      form: true
    },
    reunion: {
      keys: ['reunion', 'videollamada', 'zoom', 'meet', 'presencial', 'visitarlos', 'agendar'],
      a: 'Trabajamos de forma <b>remota</b> con videollamadas (Google Meet) y WhatsApp, así atendemos a todo Ecuador y el exterior. 📅 Déjame tu nombre y WhatsApp y coordinamos la reunión:',
      form: true
    },
    cotizador: {
      keys: ['calculadora', 'calculadora de precios', 'cotizador', 'calcular', 'simulador'],
      a: 'En nuestro <b>cotizador</b> eliges el tipo de proyecto y las funciones, y ves el presupuesto estimado al instante. 🧮',
      links: [['Abrir cotizador', '/cotizador']],
      chips: [['📝 Cotizar conmigo', 'cotizar']]
    },
    descuento: {
      keys: ['descuento', 'promocion', 'oferta', 'rebaja', 'mas barato si'],
      a: 'Nuestros precios ya son transparentes y de pago único 😊. Si tienes un caso especial (varios proyectos, ONG, etc.), coméntaselo al equipo y lo revisamos contigo.',
      chips: [['📞 Que me contacten', 'lead'], ['Precios', 'precios']]
    },
    blog: {
      keys: ['blog', 'articulos', 'guias', 'consejos', 'aprender'],
      a: 'En nuestro blog tenemos guías prácticas: cuánto cuesta una web en Ecuador, SEO local, pasarelas de pago, cuándo necesitas un ERP y más. 📚',
      links: [['Ir al blog', '/blog'], ['¿Cuánto cuesta una web?', '/blog/cuanto-cuesta-una-pagina-web-en-ecuador']]
    },
    mas: {
      keys: ['que mas', 'otras preguntas', 'ayuda', 'menu', 'opciones', 'que puedes hacer', 'que sabes'],
      a: 'Puedo responderte sobre muchos temas 🤓. Toca uno o escríbeme tu pregunta:',
      chips: [['⏱️ Tiempos de entrega', 'tiempos'], ['🌐 ¿Dominio incluido?', 'hosting'], ['💳 Formas de pago', 'pagos'], ['🧾 Facturación SRI', 'sri'], ['🦷 Sistemas para clínicas', 'productos'], ['✏️ ¿Puedo editarla yo?', 'editar'], ['🔐 ¿El código es mío?', 'codigo'], ['📅 ¿Hay mensualidades?', 'mensualidad'], ['🔍 Auditoría gratis', 'auditoria'], ['🛠️ Cómo trabajamos', 'proceso'], ['🤝 Garantía', 'garantia'], ['👥 Quiénes somos', 'nosotros'], ['🕒 Horario', 'horario'], ['📞 Que me contacten', 'lead']]
    },
    gracias: {
      keys: ['gracias', 'muchas gracias', 'genial', 'perfecto', 'excelente', 'ok gracias', 'chevere', 'bacan'],
      a: '¡Con gusto! 💙 Si te surge otra duda, aquí estoy.',
      chips: [['📝 Cotizar mi proyecto', 'cotizar'], ['Hablar con un asesor', 'humano']]
    },
    adios: {
      keys: ['chao', 'adios', 'hasta luego', 'nos vemos', 'bye'],
      a: '¡Hasta pronto! 👋 Que te vaya súper con tu proyecto.'
    }
  };

  // Mini cotización guiada
  var QUOTE = {
    tipo: [['🌐 Página web', 'Página web'], ['🛒 Tienda online', 'Tienda online'], ['⚙️ Sistema / ERP', 'Sistema o ERP a medida'], ['🦷 Sistema clínica / taller / óptica', 'Sistema listo para mi negocio'], ['🤖 Automatización / bot', 'Automatización con IA'], ['🔁 Rediseñar mi web', 'Rediseño de mi web actual']],
    plazo: [['⚡ Lo antes posible', 'lo antes posible'], ['📅 Este mes', 'este mes'], ['🧭 Solo estoy explorando', 'sin apuro, estoy explorando']],
    hint: {
      'Página web': 'Para una web, los planes van de <b>$149 a $249</b> y se entregan en 4 a 10 días hábiles.',
      'Tienda online': 'Para una tienda online, los planes van de <b>$290 a $690</b> según el número de productos.',
      'Sistema o ERP a medida': 'Los sistemas a medida parten de <b>$800</b> y se planifican en 15 a 30 días hábiles.',
      'Sistema listo para mi negocio': 'Los sistemas listos tienen licencia <b>desde $790 pago único</b> y se instalan en 48–72 horas.',
      'Automatización con IA': 'Las automatizaciones se cotizan según los flujos; muchas quedan listas en pocos días.',
      'Rediseño de mi web actual': 'Para rediseños revisamos tu web actual y te damos un precio cerrado.'
    }
  };

  // ---------------------------------------------------------------------
  // 2. Motor de coincidencias
  // ---------------------------------------------------------------------
  var norm = function (s) {
    return ' ' + String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9ñ.\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  };

  var match = function (text) {
    var t = norm(text);
    var best = null;
    var bestScore = 0;
    Object.keys(INTENTS).forEach(function (id) {
      var score = 0;
      INTENTS[id].keys.forEach(function (k) {
        // "*palabra" = palabra genérica: suma poco para que gane el tema más específico
        var weak = k.charAt(0) === '*';
        var nk = norm(weak ? k.slice(1) : k).trim();
        if (t.indexOf(' ' + nk) !== -1) score += weak ? 1 : (nk.indexOf(' ') !== -1 ? 3 : (nk.length > 3 ? 2 : 1));
      });
      if (score > bestScore) { bestScore = score; best = id; }
    });
    // "Hola, ¿cuánto cuesta?" → manda la pregunta, no el saludo
    if (best === 'hola' && t.replace(/ (hola|buenas|buenos|dias|tardes|noches|hey|que tal|saludos|ola) /g, ' ').trim().split(' ').length > 2) {
      var saved = INTENTS.hola.keys; INTENTS.hola.keys = [];
      var other = match(text); INTENTS.hola.keys = saved;
      if (other) return other;
    }
    if (/ cotiz/.test(t)) return 'cotizar';
    if (/ (quiero (una|un|mi)|necesito (una|un)|me interesa)/.test(t) && (!best || best === 'hola')) return 'cotizar';
    return best;
  };


  // ---------------------------------------------------------------------
  // 3. Cara animada: parpadeo y mirada que sigue el cursor
  //    Se dibuja un visor nuevo encima del visor de la imagen.
  //    Coordenadas en píxeles de cada imagen (medidas sobre el archivo).
  // ---------------------------------------------------------------------
  var FACES = {
    cara:   { w: 159, h: 159, cx: 78, cy: 106, rx: 47, ry: 22, eyeL: [38, 102, 64], eyeR: [92, 102, 118], eyeH: 14, mouth: [60, 115, 101, 115, 12], stroke: 5, look: 6 },
    saludo: { w: 192, h: 377, cx: 87, cy: 99, rx: 45, ry: 24, eyeL: [51, 94, 75], eyeR: [100, 92, 122], eyeH: 13, mouth: [72, 107, 104, 107, 10], stroke: 4.5, look: 5 }
  };
  var faces = [];
  var faceSVG = function (f, n) {
    var eye = function (e) {
      return '<path d="M' + e[0] + ' ' + e[1] + ' Q' + ((e[0] + e[2]) / 2) + ' ' + (e[1] - f.eyeH * 1.15) + ' ' + e[2] + ' ' + e[1] + '"/>';
    };
    var m = f.mouth;
    return '<svg class="vk-face-svg" viewBox="0 0 ' + f.w + ' ' + f.h + '" aria-hidden="true" focusable="false">' +
      '<defs><filter id="vkglow' + n + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<filter id="vksoft' + n + '"><feGaussianBlur stdDeviation="1.4"/></filter></defs>' +
      '<ellipse cx="' + f.cx + '" cy="' + f.cy + '" rx="' + f.rx + '" ry="' + f.ry + '" fill="#04070d" filter="url(#vksoft' + n + ')"/>' +
      '<g class="vk-look" fill="none" stroke="#56e6ff" stroke-width="' + f.stroke + '" stroke-linecap="round" filter="url(#vkglow' + n + ')">' +
        '<g class="vk-eyes">' + eye(f.eyeL) + eye(f.eyeR) + '</g>' +
        '<path class="vk-mouth" d="M' + m[0] + ' ' + m[1] + ' Q' + ((m[0] + m[2]) / 2) + ' ' + (m[1] + m[4]) + ' ' + m[2] + ' ' + m[3] + '"/>' +
      '</g></svg>';
  };
  var attachFace = function (wrap) {
    var f = FACES[wrap.getAttribute('data-face')];
    if (!f || wrap.querySelector('.vk-face-svg')) return;
    wrap.insertAdjacentHTML('beforeend', faceSVG(f, faces.length));
    faces.push({ wrap: wrap, look: wrap.querySelector('.vk-look'), eyes: wrap.querySelector('.vk-eyes'), f: f });
  };
  var lookAt = function (x, y) {
    faces.forEach(function (fc) {
      var r = fc.wrap.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return;
      var fx = r.left + r.width * (fc.f.cx / fc.f.w);
      var fy = r.top + r.height * (fc.f.cy / fc.f.h);
      var dx = x - fx, dy = y - fy;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var k = Math.min(1, d / 260) * fc.f.look;
      fc.look.style.transform = 'translate(' + (dx / d * k).toFixed(2) + 'px,' + (dy / d * k * 0.6).toFixed(2) + 'px)';
    });
  };
  var startFaces = function () {
    document.querySelectorAll('.vk-face[data-face]').forEach(attachFace);
    if (reduceMotion || !faces.length) return;
    var px = 0, py = 0, queued = false;
    window.addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY;
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; lookAt(px, py); });
    }, { passive: true });
    var blink = function () {
      faces.forEach(function (fc) {
        fc.eyes.classList.add('is-blink');
        setTimeout(function () { fc.eyes.classList.remove('is-blink'); }, 150);
      });
      setTimeout(blink, 2600 + Math.random() * 3400);
    };
    setTimeout(blink, 1800);
  };

  // ---------------------------------------------------------------------
  // 4. Estado e interfaz del chat
  // ---------------------------------------------------------------------
  var state = { open: false, msgs: [], teased: false, quote: null, summary: '', typed: '' };
  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (saved && Array.isArray(saved.msgs)) {
      state.msgs = saved.msgs.slice(-40);
      state.teased = !!saved.teased;
      state.open = !!saved.open;
      state.summary = saved.summary || '';
    }
  } catch (e) { /* almacenamiento no disponible */ }
  var persist = function () {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ msgs: state.msgs.slice(-40), teased: state.teased, open: state.open, summary: state.summary }));
    } catch (e) { /* lleno o bloqueado */ }
  };

  var el = function (tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };

  var ICON_SEND = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var ICON_X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_WA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.5 2 2 6.5 2 12c0 1.9.5 3.7 1.5 5.2L2 22l4.9-1.3C8.4 21.5 10.1 22 12 22c5.5 0 10-4.5 10-10S17.5 2 12 2zm0 18c-1.7 0-3.4-.5-4.8-1.3l-.3-.2-3.2.8.9-3.1-.2-.3C3.6 14.5 3 13.3 3 12c0-4.9 4.1-9 9-9s9 4.1 9 9-4.1 9-9 9z"/></svg>';
  var ICON_RESET = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  var MINI = '<span class="vk-mini"><img src="/img/bot/cara.webp" alt="" width="159" height="159"></span>';

  var root = el('div', 'vk');
  root.innerHTML =
    '<div class="vk-teaser" hidden>' +
      '<button type="button" class="vk-teaser-x" aria-label="Cerrar mensaje">' + ICON_X + '</button>' +
      '<p><b>¡Hola! Soy Vekti</b> 👋<br>¿Te ayudo a cotizar tu web o sistema?</p>' +
    '</div>' +
    '<button type="button" class="vk-launcher" aria-controls="vk-panel" aria-expanded="false" aria-label="Abrir chat con Vekti, asistente virtual">' +
      '<span class="vk-face vk-launcher-face" data-face="cara"><img src="/img/bot/cara.webp" alt="" width="159" height="159" decoding="async"></span>' +
      '<span class="vk-launcher-x" aria-hidden="true">' + ICON_X + '</span>' +
      '<span class="vk-dot" aria-hidden="true"></span>' +
    '</button>' +
    '<section class="vk-panel" id="vk-panel" role="dialog" aria-modal="false" aria-labelledby="vk-title" hidden>' +
      '<header class="vk-head">' +
        '<span class="vk-avatar"><span class="vk-face" data-face="cara"><img src="/img/bot/cara.webp" alt="" width="159" height="159"></span></span>' +
        '<span class="vk-id"><strong id="vk-title">Vekti</strong><small><i></i> Asistente de Vektra · responde al instante</small></span>' +
        '<button type="button" class="vk-icon-btn vk-reset" aria-label="Reiniciar conversación" title="Reiniciar conversación">' + ICON_RESET + '</button>' +
        '<button type="button" class="vk-icon-btn vk-close" aria-label="Cerrar chat">' + ICON_X + '</button>' +
      '</header>' +
      '<div class="vk-log" role="log" aria-live="polite" aria-relevant="additions"></div>' +
      '<form class="vk-form" autocomplete="off">' +
        '<label class="vk-sr" for="vk-input">Escribe tu pregunta</label>' +
        '<input id="vk-input" class="vk-input" type="text" maxlength="300" placeholder="Escribe tu pregunta…" enterkeyhint="send">' +
        '<button type="submit" class="vk-send" aria-label="Enviar">' + ICON_SEND + '</button>' +
      '</form>' +
      '<a class="vk-human" target="_blank" rel="noopener" href="' + waLink('Hola Vektra Systems, vengo de la web y quiero hablar con un asesor.') + '">' + ICON_WA + ' ¿Prefieres una persona? Escríbenos por WhatsApp</a>' +
    '</section>';

  var teaser = root.querySelector('.vk-teaser');
  var launcher = root.querySelector('.vk-launcher');
  var panel = root.querySelector('.vk-panel');
  var log = root.querySelector('.vk-log');
  var form = root.querySelector('.vk-form');
  var input = root.querySelector('.vk-input');

  var scrollDown = function () { log.scrollTop = log.scrollHeight; };
  var removeChips = function () { log.querySelectorAll('.vk-chips').forEach(function (c) { c.remove(); }); };

  var addUser = function (text, record) {
    var b = el('div', 'vk-msg vk-user');
    b.textContent = text;
    log.appendChild(b);
    if (record !== false) { state.msgs.push({ u: text }); persist(); }
    scrollDown();
  };

  // Burbuja del bot. r.a es HTML propio (o markdown de la IA ya escapado);
  // los enlaces de acciones se crean con DOM.
  var buildBot = function (r) {
    var wrap = el('div', 'vk-row', MINI);
    var b = el('div', 'vk-msg vk-bot', r.a);
    if (r.img) {
      var pic = el('img', 'vk-msg-pose');
      pic.src = r.img; pic.alt = ''; pic.width = 214; pic.height = 326;
      b.insertBefore(pic, b.firstChild);
    }
    if ((r.links && r.links.length) || r.wa) {
      var acts = el('div', 'vk-acts');
      if (r.wa) {
        var w = el('a', 'vk-act vk-act-wa', ICON_WA + ' Escribir por WhatsApp');
        w.setAttribute('href', waLink(r.wa)); w.setAttribute('target', '_blank'); w.setAttribute('rel', 'noopener');
        acts.appendChild(w);
      }
      (r.links || []).forEach(function (l) {
        var a = el('a', 'vk-act'); a.textContent = l[0]; a.setAttribute('href', l[1]);
        acts.appendChild(a);
      });
      b.appendChild(acts);
    }
    wrap.appendChild(b);
    return wrap;
  };

  var addChips = function (chips) {
    if (!chips || !chips.length) return;
    var c = el('div', 'vk-chips');
    chips.forEach(function (ch) {
      var btn = el('button', 'vk-chip'); btn.type = 'button';
      btn.textContent = ch[0];
      btn.setAttribute('data-intent', ch[1]);
      if (ch[2]) btn.setAttribute('data-value', ch[2]);
      c.appendChild(btn);
    });
    log.appendChild(c);
  };

  var typing = null;
  var showTyping = function () {
    removeChips();
    if (typing) typing.remove();
    typing = el('div', 'vk-row vk-typing-row', MINI + '<div class="vk-msg vk-bot vk-typing" aria-label="Vekti está escribiendo"><i></i><i></i><i></i></div>');
    log.appendChild(typing);
    scrollDown();
    return typing;
  };
  var finishBot = function (ty, r) {
    ty.remove();
    if (typing === ty) typing = null;
    var node = buildBot(r);
    log.appendChild(node);
    state.msgs.push({ b: node.querySelector('.vk-msg').innerHTML });
    addChips(r.chips);
    if (r.form) showLeadForm();
    persist();
    scrollDown();
  };
  var botSay = function (r, delay) {
    var ty = showTyping();
    var wait = reduceMotion ? 150 : (delay != null ? delay : Math.min(1100, 380 + r.a.length * 2.2));
    setTimeout(function () { finishBot(ty, r); }, wait);
  };

  var fallback = function (q) {
    return {
      a: 'Mmm, esa no me la sé todavía 🤔. Puedo contarte de <b>precios, tiempos, páginas web, tiendas online, sistemas, automatización, hosting y formas de pago</b>.<br><br>O te paso con una persona del equipo con tu pregunta lista:',
      wa: 'Hola Vektra Systems, tengo una consulta: ' + q,
      chips: [['📞 Que me contacten', 'lead']].concat(MENU)
    };
  };

  // ---- Formulario de contacto dentro del chat ----
  var lastQuestion = function () { return state.typed || ''; };
  var showLeadForm = function () {
    log.querySelectorAll('.vk-lead').forEach(function (f) { f.remove(); });
    var f = el('form', 'vk-lead');
    f.setAttribute('novalidate', '');
    f.innerHTML =
      '<label><span>Tu nombre</span><input name="nombre" type="text" autocomplete="name" maxlength="120" required></label>' +
      '<label><span>Tu WhatsApp</span><input name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" maxlength="40" placeholder="09…" required></label>' +
      '<input name="website" type="text" tabindex="-1" autocomplete="off" class="vk-sr" aria-hidden="true">' +
      '<button type="submit" class="vk-lead-btn">Enviar mis datos</button>' +
      '<p class="vk-lead-msg" role="status"></p>';
    log.appendChild(f);
    scrollDown();
    f.querySelector('input[name="nombre"]').focus({ preventScroll: true });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var nombre = f.nombre.value.trim();
      var wa = f.whatsapp.value.trim();
      var msg = f.querySelector('.vk-lead-msg');
      if (!nombre || !/^[+\d][\d\s()-]{6,}$/.test(wa)) {
        msg.textContent = 'Escribe tu nombre y un número válido, por ejemplo 0991234567.';
        return;
      }
      var btn = f.querySelector('button');
      btn.disabled = true; btn.textContent = 'Enviando…'; msg.textContent = '';
      fetch('/api/vekti-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nombre, whatsapp: wa, resumen: state.summary, pregunta: lastQuestion(), page: location.pathname, website: f.website.value })
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.httpOk = r.ok; return j; }); })
        .then(function (res) {
          if (!res.httpOk || !res.ok) throw new Error(res.error || 'error');
          f.remove();
          addUser('📋 ' + nombre + ' · ' + wa);
          botSay({
            img: '/img/bot/pulgar.webp',
            a: '¡Listo, ' + esc(nombre.split(' ')[0]) + '! 🙌 El equipo de Vektra te escribirá a tu WhatsApp en menos de 2 horas hábiles.',
            chips: [['Ver ejemplos', 'portafolio'], ['Formas de pago', 'pagos']]
          });
        })
        .catch(function (err) {
          btn.disabled = false; btn.textContent = 'Enviar mis datos';
          msg.innerHTML = '';
          msg.appendChild(document.createTextNode((err && err.message && err.message !== 'error' ? err.message : 'No pudimos enviar tus datos.') + ' '));
          var a = el('a', null); a.textContent = 'Escríbenos por WhatsApp';
          a.href = waLink('Hola Vektra Systems, soy ' + nombre + '. ' + (state.summary || 'Quiero información.'));
          a.target = '_blank'; a.rel = 'noopener';
          msg.appendChild(a);
        });
    });
  };

  // ---- Flujo de cotización ----
  var quoteStep = function (step, value) {
    if (step === 'start') {
      state.quote = {};
      botSay({ a: '¡Vamos! 🚀 Te hago 2 preguntas rápidas.<br><b>1/2 · ¿Qué quieres crear?</b>', chips: QUOTE.tipo.map(function (t) { return [t[0], 'q-tipo', t[1]]; }) });
    } else if (step === 'tipo') {
      state.quote = state.quote || {};
      state.quote.tipo = value;
      botSay({ a: '¡Buena elección! ' + (QUOTE.hint[value] || '') + '<br><br><b>2/2 · ¿Para cuándo lo necesitas?</b>', chips: QUOTE.plazo.map(function (p) { return [p[0], 'q-plazo', p[1]]; }) });
    } else if (step === 'plazo') {
      var tipo = (state.quote || {}).tipo || 'un proyecto';
      state.summary = 'Proyecto: ' + tipo + ' · Plazo: ' + value;
      botSay({
        a: '¡Listo! 🙌 Este es tu resumen:<ul><li><b>Proyecto:</b> ' + tipo + '</li><li><b>Plazo:</b> ' + value + '</li></ul>Déjame tu nombre y WhatsApp y el equipo te envía una <b>propuesta con precio cerrado</b> en menos de 2 horas hábiles. O envíalo tú mismo por WhatsApp:',
        wa: 'Hola Vektra Systems 👋 Vekti me ayudó a armar esto:\n• Proyecto: ' + tipo + '\n• Plazo: ' + value + '\n¿Me pueden enviar una propuesta?',
        links: [['Calcular presupuesto detallado', '/cotizador']],
        form: true
      });
      state.quote = null;
    }
  };

  var respond = function (id, raw) {
    if (id === 'cotizar') return quoteStep('start');
    if (id === 'lead') {
      return botSay({ a: '¡Perfecto! 😊 Déjame tu <b>nombre</b> y tu <b>WhatsApp</b> y una persona del equipo te contacta.', form: true });
    }
    var r = INTENTS[id];
    if (r) return botSay(r);
    botSay(fallback(raw));
  };

  var ask = function (text) {
    text = String(text || '').trim();
    if (!text) return;
    addUser(text);
    state.typed = text;
    var id = /contact(en|ar)me|ll[aá]m(en|ame)me|me (llamen|contacten|escriban)/i.test(text) ? 'lead' : match(text);
    respond(id, text);
  };

  // Restaurar conversación previa (navegación entre páginas)
  var render = function () {
    log.innerHTML = '';
    if (!state.msgs.length) {
      botSay({
        a: '¡Hola! 👋 Soy <b>Vekti</b>, el asistente virtual de <b>Vektra Systems</b>. Pregúntame por precios, tiempos o qué solución le conviene a tu negocio.',
        chips: MENU
      }, 300);
      return;
    }
    state.msgs.forEach(function (m) {
      if (m.u != null) addUser(m.u, false);
      else if (m.b != null) {
        var row = el('div', 'vk-row', MINI);
        row.appendChild(el('div', 'vk-msg vk-bot', m.b));
        log.appendChild(row);
      }
    });
    addChips(MENU);
    scrollDown();
  };

  var rendered = false;
  var setOpen = function (open, focus) {
    state.open = open;
    root.classList.toggle('is-open', open);
    launcher.setAttribute('aria-expanded', String(open));
    launcher.setAttribute('aria-label', open ? 'Cerrar chat con Vekti' : 'Abrir chat con Vekti, asistente virtual');
    if (open) {
      panel.hidden = false;
      hideTeaser();
      if (!rendered) { render(); rendered = true; }
      requestAnimationFrame(function () { panel.classList.add('is-in'); scrollDown(); });
      if (focus !== false && window.matchMedia('(min-width: 721px)').matches) input.focus({ preventScroll: true });
      document.body.classList.add('vk-open');
    } else {
      panel.classList.remove('is-in');
      document.body.classList.remove('vk-open');
      setTimeout(function () { if (!state.open) panel.hidden = true; }, reduceMotion ? 0 : 220);
    }
    persist();
  };

  var hideTeaser = function () {
    teaser.hidden = true;
    state.teased = true;
    persist();
  };

  // Eventos
  launcher.addEventListener('click', function () { setOpen(!state.open); if (!state.open) launcher.focus(); });
  root.querySelector('.vk-close').addEventListener('click', function () { setOpen(false); launcher.focus(); });
  root.querySelector('.vk-reset').addEventListener('click', function () {
    state.msgs = []; state.quote = null; state.summary = ''; persist(); render(); input.focus({ preventScroll: true });
  });
  teaser.querySelector('.vk-teaser-x').addEventListener('click', function (e) { e.stopPropagation(); hideTeaser(); });
  teaser.addEventListener('click', function () { setOpen(true); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = '';
    ask(v);
  });

  log.addEventListener('click', function (e) {
    // En móvil el chat ocupa la pantalla: al seguir un enlace interno, no reabrirlo en la siguiente página
    var link = e.target.closest('a.vk-act');
    if (link && !link.target && window.matchMedia('(max-width: 720px)').matches) { state.open = false; persist(); return; }
    var chip = e.target.closest('.vk-chip');
    if (!chip) return;
    var intent = chip.getAttribute('data-intent');
    var value = chip.getAttribute('data-value');
    addUser(chip.textContent.replace(/^[^\wÁÉÍÓÚáéíóúñÑ¿]+/, '').trim() || chip.textContent);
    if (intent === 'q-tipo') quoteStep('tipo', value);
    else if (intent === 'q-plazo') quoteStep('plazo', value);
    else respond(intent, chip.textContent);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.open) { setOpen(false); launcher.focus(); }
  });

  // Disparadores desde la página: [data-vekti-open] y [data-vekti-ask]
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-vekti-open], [data-vekti-ask]');
    if (!t) return;
    e.preventDefault();
    var q = t.getAttribute('data-vekti-ask');
    if (!state.open) setOpen(true, !q);
    if (q) setTimeout(function () { ask(q); }, rendered && state.msgs.length ? 0 : 450);
  });

  // Ocultar el botón cerca del pie de página (igual que WhatsApp flotante)
  var footer = document.querySelector('.footer');
  if (footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { root.classList.toggle('near-footer', entry.isIntersecting); });
    }, { threshold: 0.1 }).observe(footer);
  }

  document.body.appendChild(root);
  document.body.classList.add('has-vekti');
  startFaces();

  if (state.open) setOpen(true, false);

  // Mensaje de bienvenida: una vez por sesión, tras unos segundos
  if (!state.teased && !state.open) {
    setTimeout(function () {
      if (state.open || state.teased) return;
      teaser.hidden = false;
      setTimeout(function () { if (!state.open) teaser.hidden = true; }, 12000);
    }, 6000);
  }
})();
