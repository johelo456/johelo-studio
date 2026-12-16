import type { AvailabilityDay, PlanItem, ProjectItem, ServiceItem, SiteSettings } from "./types";

export const DEFAULT_SETTINGS: SiteSettings = {
  brand_name: "Johelo Studio",
  owner_name: "Joel Molina",
  whatsapp: "573004367886",
  whatsapp_display: "+57 300 436 78 86",
  email: "info@johelostudio.com",
  city_es: "Bucaramanga, Colombia",
  city_en: "Bucaramanga, Colombia",
  instagram_url: "https://www.instagram.com/johe_desing/",
  behance_url: "https://www.behance.net/johelodg",
  hero_greeting_es: "No es gastar por gastar.",
  hero_greeting_en: "Don't just spend.",
  hero_name: "Es saber invertir.",
  hero_bio_es:
    "Este año tu proyecto despega con web, video y marca hechos para devolverte clientes.",
  hero_bio_en:
    "Launch this year with fast web, commercial video, and brand craft built to bring clients back.",
  hero_cta_es: "Ver planes y precios",
  hero_cta_en: "Explore plans",
  hero_video_url: "",
  marquee_headline_es: "Siempre avanzando. Tu marca también.",
  marquee_headline_en: "Always moving forward. So should your brand.",
  marquee_sub_es:
    "Diseño real, edición en DaVinci y web veloz sin pagar agencias infladas.",
  marquee_sub_en:
    "Real craft, DaVinci video, and fast web without agency markups.",
  availability_note_es: "Presencial en Bucaramanga o videollamada.",
  availability_note_en: "In person in Bucaramanga or video call.",
  cloudinary_cloud: "",
  cloudinary_preset: "",
  bunny_library_id: "",
  bunny_cdn_host: "",
  gcal_webhook_url: "",
  gcal_webhook_secret: "",
  google_place_id: "",
  google_places_api_key: "",
  google_review_url: "",
  google_reviews_webhook_secret: "",
  google_reviews_min: 10,
  google_rating: 0,
  google_rating_count: 0,
  google_reviews_last_sync: "",
};

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: "proj-ciclico-video",
    slug: "ciclico-ep-kabir",
    category: "video",
    featured: 1,
    published: 1,
    sort_order: 1,
    show_in_hero: 1,
    show_in_carousel: 1,
    show_in_marquee: 1,
    video_aspect: "9:16",
    title_es: "Cíclico · Ep. Kabir",
    title_en: "Cíclico · Ep. Kabir",
    client_name: "Cíclico Menswear",
    year: "2026",
    cover_image: "/media/projects/ciclico-video.webp",
    cover_image_sm: "/media/projects/ciclico-video-sm.webp",
    video_url: "",
    live_url: "",
    problem_es:
      "Una marca de moda masculina necesitaba anuncios verticales con ritmo real y diseño sonoro envolvente para retener atención en los primeros 3 segundos.",
    problem_en:
      "A menswear brand needed vertical ad reels with tight pacing and layered sound design to hold viewer retention past the first 3 seconds.",
    solution_es:
      "Edición completa en DaVinci Resolve Studio con múltiples pistas de audio SFX, colorimetría cinematográfica y subtítulos dinámicos pensados para pauta.",
    solution_en:
      "Full DaVinci Resolve Studio edit featuring multi-track SFX layering, cinematic color grading, and kinetic captions tailored for paid social.",
    result_es:
      "Pieza lista para pauta en Instagram y TikTok con retención superior y estética de campaña comercial.",
    result_en:
      "Paid-ready Instagram and TikTok campaign cut delivering stronger watch time and commercial polish.",
  },
  {
    id: "proj-kinedzu-box",
    slug: "kinedzu-packaging",
    category: "packaging",
    featured: 1,
    published: 1,
    sort_order: 2,
    title_es: "Kinedzu · Empaque & Unboxing",
    title_en: "Kinedzu · Packaging & Unboxing",
    client_name: "Kinedzu Kreations",
    year: "2026",
    cover_image: "/media/projects/kinedzu-box.webp",
    cover_image_sm: "/media/projects/kinedzu-box-sm.webp",
    video_url: "",
    live_url: "",
    problem_es:
      "Sus envíos salían en cajas genéricas sin recordación de marca ni sensación premium al llegar a manos del comprador.",
    problem_en:
      "Shipments went out in generic plain boxes with zero brand recall or premium unboxing feel.",
    solution_es:
      "Sistema de empaque en cartón negro mate con cinta de seguridad impresa a medida y calcomanía troquelada con perfil de color calibrado para producción real.",
    solution_en:
      "Matte-black shipping box system with custom branded packing tape and die-cut color-calibrated decals engineered for real print production.",
    result_es:
      "Experiencia de unboxing memorable que eleva el valor percibido del producto y fomenta contenido orgánico.",
    result_en:
      "Memorable unboxing experience that raises perceived value and encourages organic customer shares.",
  },
  {
    id: "proj-tatoo3d-video",
    slug: "tatoo3d-commercial-reel",
    category: "video",
    featured: 1,
    published: 1,
    sort_order: 3,
    title_es: "Tatoo3D · Serie de Reels",
    title_en: "Tatoo3D · Commercial Reels",
    client_name: "Tatoo3D Studio",
    year: "2026",
    cover_image: "/media/projects/tatoo3d-video.webp",
    cover_image_sm: "/media/projects/tatoo3d-video-sm.webp",
    video_url: "",
    live_url: "",
    problem_es:
      "Mostrar piezas impresas en 3D con fotos estáticas no transmitía la textura, el detalle ni el valor artesanal del trabajo.",
    problem_en:
      "Static product photos failed to communicate the tactile texture, precision, and craft behind custom 3D-printed pieces.",
    solution_es:
      "Producción de 3 formatos de reel en DaVinci Resolve sincronizados al ritmo musical con diseño de sonido táctil y cierres orientados a conversión.",
    solution_en:
      "Produced three distinct reel cuts in DaVinci Resolve synced to beat cadence with tactile sound design and conversion-focused endings.",
    result_es:
      "Mayor claridad del producto en segundos y aumento directo de consultas calificadas por mensaje.",
    result_en:
      "Instant product clarity within seconds and a direct lift in qualified DM inquiries.",
  },
  {
    id: "proj-kinedzu-identity",
    slug: "kinedzu-brand-system",
    category: "identity",
    featured: 1,
    published: 1,
    sort_order: 4,
    title_es: "Kinedzu · Identidad & Etiquetas",
    title_en: "Kinedzu · Identity & Hangtags",
    client_name: "Kinedzu Kreations",
    year: "2026",
    cover_image: "/media/projects/kinedzu-identity.webp",
    cover_image_sm: "/media/projects/kinedzu-identity-sm.webp",
    video_url: "",
    live_url: "",
    problem_es:
      "Necesitaban un sistema gráfico 100% original capaz de funcionar desde un sticker circular pequeño hasta etiquetas colgantes y gran formato.",
    problem_en:
      "Needed a 100% original graphic system that scales cleanly from circular decals to woven hangtags and signage.",
    solution_es:
      "Diseño 100% artesanal de logotipo, isotipo compacto, variantes cromáticas y papelería técnica lista para imprenta y troquelado.",
    solution_en:
      "100% handcrafted wordmark, compact emblem, color-coded sticker variants, and print-ready hangtag specifications.",
    result_es:
      "Identidad coherente y reconocible en cada punto de contacto físico y digital de la marca.",
    result_en:
      "Cohesive, unmistakably recognizable identity across every physical and digital brand touchpoint.",
  },
  {
    id: "proj-web-conversion",
    slug: "landing-conversion-rapida",
    category: "web",
    featured: 1,
    published: 1,
    sort_order: 5,
    title_es: "Web Comercial Ultrarrápida",
    title_en: "Ultra-Fast Commercial Web",
    client_name: "Arquitectura Johelo Web",
    year: "2026",
    cover_image: "/media/projects/web-showcase-1.webp",
    cover_image_sm: "/media/projects/web-showcase-1-sm.webp",
    video_url: "",
    live_url: "",
    problem_es:
      "Negocios que invertían en pauta perdían clientes porque sus páginas tardaban 6+ segundos en abrir desde celulares con datos móviles.",
    problem_en:
      "Businesses running paid ads were losing buyers because slow sites took 6+ seconds to load on mobile data.",
    solution_es:
      "Desarrollo web a medida con embudo claro, catálogo administrable y arquitectura de carga rápida pensada primero para pantallas móviles.",
    solution_en:
      "Custom web architecture with clear sales funnel, self-editable catalog, and mobile-first speed optimization.",
    result_es:
      "Sitio listo para recibir tráfico pago sin fugas, con botón directo a reunión y WhatsApp.",
    result_en:
      "Ad-ready web storefront that stops mobile drop-offs and routes buyers straight to meetings and WhatsApp.",
  },
  {
    id: "proj-web-catalogo",
    slug: "tienda-catalogo-local",
    category: "web",
    featured: 1,
    published: 1,
    sort_order: 6,
    title_es: "Catálogo & Agenda Digital",
    title_en: "Digital Catalog & Booking",
    client_name: "Sistema para Negocios",
    year: "2026",
    cover_image: "/media/projects/web-showcase-2.webp",
    cover_image_sm: "/media/projects/web-showcase-2-sm.webp",
    video_url: "",
    live_url: "",
    problem_es:
      "Emprendedores respondían las mismas preguntas todo el día por chat sin filtrar clientes reales ni cerrar citas ordenadas.",
    problem_en:
      "Founders spent hours answering repetitive chat messages without qualifying buyers or booking structured calls.",
    solution_es:
      "Página web con muestra visual inmediata, precios orientativos y agenda interactiva conectada a WhatsApp para cerrar reuniones.",
    solution_en:
      "Focused web showcase with instant visual proof, transparent scope framing, and WhatsApp-connected interactive booking.",
    result_es:
      "Menos tiempo perdido respondiendo curiosos y más reuniones agendadas con clientes listos para invertir.",
    result_en:
      "Less time lost in endless DMs and more booked meetings with ready-to-invest clients.",
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: "srv-web",
    sort_order: 1,
    is_primary: 1,
    category: "web",
    title_es: "Páginas Web de Conversión",
    title_en: "High-Converting Websites",
    note_es:
      "Sitios ultrarrápidos para celular y PC diseñados para transformar visitas de pauta en reuniones y ventas.",
    note_en:
      "Blazing-fast mobile-first sites engineered to turn ad clicks into booked calls and sales.",
    price_hint_es: "Adaptable a tu etapa",
    price_hint_en: "Scoped to your stage",
  },
  {
    id: "srv-video",
    sort_order: 2,
    is_primary: 1,
    category: "video",
    title_es: "Edición de Video Comercial",
    title_en: "Commercial Video Editing",
    note_es:
      "Reels, anuncios y piezas en DaVinci Resolve con ritmo, color y sonido que retienen y venden.",
    note_en:
      "Reels, ads, and brand edits in DaVinci Resolve with pacing, grade, and sound built to convert.",
    price_hint_es: "Por pieza o paquete mensual",
    price_hint_en: "Per cut or monthly pack",
  },
  {
    id: "srv-identity",
    sort_order: 3,
    is_primary: 0,
    category: "identity",
    title_es: "Identidad Corporativa",
    title_en: "Brand Identity Systems",
    note_es:
      "Sistemas visuales 100% talento humano para que tu empresa se vea sólida desde el primer vistazo.",
    note_en:
      "100% human-crafted visual systems so your business looks established from day one.",
    price_hint_es: "Manual + aplicaciones",
    price_hint_en: "Guidelines + assets",
  },
  {
    id: "srv-logo",
    sort_order: 4,
    is_primary: 0,
    category: "identity",
    title_es: "Logotipos Artesanales",
    title_en: "Handcrafted Logos",
    note_es:
      "Construcción vectorial precisa y original, pensada para bordado, impresión, web y redes.",
    note_en:
      "Original vector mark construction built to work in print, embroidery, web, and social.",
    price_hint_es: "100% diseño humano",
    price_hint_en: "100% human craft",
  },
  {
    id: "srv-packaging",
    sort_order: 5,
    is_primary: 0,
    category: "packaging",
    title_es: "Empaques, Cajas & Sobres",
    title_en: "Packaging, Boxes & Envelopes",
    note_es:
      "Troqueles, cintas, etiquetas y cajas con conocimiento real de preprensa y producción.",
    note_en:
      "Dielines, tape, hangtags, and boxes backed by hands-on print production expertise.",
    price_hint_es: "Listo para imprenta",
    price_hint_en: "Press-ready files",
  },
  {
    id: "srv-largeformat",
    sort_order: 6,
    is_primary: 0,
    category: "packaging",
    title_es: "Gran Formato & Pendones",
    title_en: "Signage & Large Format",
    note_es:
      "Avisos exteriores, pendones y material POP con manejo técnico de color CMYK y resolución.",
    note_en:
      "Outdoor banners, signage, and POP displays with calibrated CMYK print accuracy.",
    price_hint_es: "Color real en calle",
    price_hint_en: "True outdoor color",
  },
  {
    id: "srv-stamps",
    sort_order: 7,
    is_primary: 0,
    category: "packaging",
    title_es: "Papelería, Sellos & Stickers",
    title_en: "Stationery, Stamps & Decals",
    note_es:
      "Piezas táctiles económicas que convierten cada entrega física en publicidad permanente.",
    note_en:
      "Cost-smart tactile pieces that turn every physical delivery into lasting brand recall.",
    price_hint_es: "Alto impacto / bajo costo",
    price_hint_en: "High impact / smart cost",
  },
  {
    id: "srv-ads-creative",
    sort_order: 8,
    is_primary: 0,
    category: "video",
    title_es: "Creativos para Pauta",
    title_en: "Paid Ad Creatives",
    note_es:
      "Variaciones visuales y ganchos en video para sacarle el jugo a tu presupuesto en Meta y TikTok.",
    note_en:
      "Visual hooks and video variations built to stretch every dollar in Meta and TikTok ads.",
    price_hint_es: "Enfoque en retorno",
    price_hint_en: "ROI-first hooks",
  },
  {
    id: "srv-strategy",
    sort_order: 9,
    is_primary: 0,
    category: "web",
    title_es: "Ruta de Inversión Inteligente",
    title_en: "Smart Creative Roadmap",
    note_es:
      "Te digo exactamente qué pieza hacer primero según tu presupuesto para no botar el dinero.",
    note_en:
      "Honest prioritization of what to produce first so you never waste marketing budget.",
    price_hint_es: "Incluido en la reunión",
    price_hint_en: "Included in discovery",
  },
];

export const DEFAULT_PLANS: PlanItem[] = [
  {
    id: "plan-web-inicio",
    sort_order: 1,
    billing_kind: "one_time",
    is_popular: 0,
    published: 1,
    name_es: "Landing de Conversión",
    name_en: "Conversion Landing",
    desc_es: "Página enfocada en recibir pauta (Meta/Google Ads) y convertir visitas en reuniones.",
    desc_en: "Focused landing built for paid traffic (Meta/Google Ads) and direct bookings.",
    price_cop: 1190000,
    price_usd: 350,
    period_es: "pago único aprox.",
    period_en: "approx. one-time",
    features_es: [
      "Diseño a medida (1 a 3 secciones de venta)",
      "Velocidad móvil instantánea + SEO técnico base",
      "Agenda conectada a Google Calendar y WhatsApp",
      "Integración de dominio propio y HTTPS gratis",
      "Hasta 2 rondas de ajustes antes de lanzar",
    ],
    features_en: [
      "Custom design (1 to 3 sales sections)",
      "Instant mobile speed + core technical SEO",
      "Google Calendar & WhatsApp booking flow",
      "Custom domain + free HTTPS setup",
      "Up to 2 revision rounds before launch",
    ],
  },
  {
    id: "plan-web-impulso",
    sort_order: 2,
    billing_kind: "one_time",
    is_popular: 1,
    published: 1,
    name_es: "Web de Ventas & Admin",
    name_en: "Sales Website & Admin",
    desc_es: "Sitio comercial completo y autoadministrable sin mensualidades de plataformas.",
    desc_en: "Full self-editable commercial website with zero monthly platform bloat.",
    price_cop: 2290000,
    price_usd: 680,
    period_es: "pago único aprox.",
    period_en: "approx. one-time",
    features_es: [
      "Hasta 6 páginas/secciones diseñadas desde cero",
      "Panel privado para editar proyectos, catálogo y precios",
      "Agenda interactiva, sala de chat y Google Calendar",
      "SEO local y estructurado + 95+ en velocidad móvil",
      "30 días de acompañamiento directo post-lanzamiento",
    ],
    features_en: [
      "Up to 6 custom-crafted pages/sections",
      "Private admin panel to edit catalog & pricing",
      "Interactive booking, private chat & Google Calendar",
      "Local & structured SEO + 95+ mobile speed",
      "30 days of direct post-launch support",
    ],
  },
  {
    id: "plan-base-marca",
    sort_order: 3,
    billing_kind: "one_time",
    is_popular: 0,
    published: 1,
    name_es: "Lanzamiento Total (Marca + Web)",
    name_en: "Full Launch (Brand + Web)",
    desc_es: "Identidad 100% artesanal + tu web de ventas lista para pautar (ahorras $390.000 COP).",
    desc_en: "100% human brand identity + your full sales website ready for ads (save $130 USD).",
    price_cop: 3290000,
    price_usd: 950,
    period_es: "pago único aprox.",
    period_en: "approx. one-time",
    features_es: [
      "Identidad visual 100% humana (logo en vectores + manual)",
      "Cesión total de derechos y archivos editables (.AI/.SVG)",
      "Sitio Web de Ventas & Admin completo incluido",
      "Sello gráfico para cajas/empaques + kit de 4 redes",
      "Correo profesional en tu dominio + SEO completo",
    ],
    features_en: [
      "100% human visual identity (vector logo + guide)",
      "Full rights transfer & editable source files (.AI/.SVG)",
      "Complete Sales Website & Admin included",
      "Packaging stamp asset + 4 social profile kits",
      "Custom domain email + full SEO setup",
    ],
  },
  {
    id: "plan-video-arranque",
    sort_order: 4,
    billing_kind: "monthly",
    is_popular: 0,
    published: 1,
    name_es: "Reels Constancia",
    name_en: "Consistent Reels",
    desc_es: "Presencia comercial constante (2 piezas/semana) con edición profesional en DaVinci.",
    desc_en: "Consistent commercial presence (2 cuts/week) edited in DaVinci Resolve.",
    price_cop: 1250000,
    price_usd: 360,
    period_es: "mes aprox.",
    period_en: "approx. / month",
    features_es: [
      "8 Reels / TikToks editados en DaVinci Resolve",
      "Ritmo de retención, diseño sonoro SFX y subtítulos",
      "Colorimetría profesional y entrega 9:16 lista para redes",
      "Hasta 2 rondas de ajustes por pieza (envías el crudo)",
    ],
    features_en: [
      "8 Reels / TikToks edited in DaVinci Resolve",
      "Retention pacing, layered SFX & kinetic captions",
      "Pro color grade & ad-ready 9:16 exports",
      "Up to 2 revision rounds per video (from your footage)",
    ],
  },
  {
    id: "plan-video-crecimiento",
    sort_order: 5,
    billing_kind: "monthly",
    is_popular: 1,
    published: 1,
    name_es: "Motor de Pauta & Reels",
    name_en: "Paid Ads & Reels Engine",
    desc_es: "Volumen y ganchos probados para marcas que invierten en pauta y quieren escalar.",
    desc_en: "Higher output and tested hooks for brands running paid ads to scale sales.",
    price_cop: 1790000,
    price_usd: 520,
    period_es: "mes aprox.",
    period_en: "approx. / month",
    features_es: [
      "12 videos comerciales editados al mes en DaVinci",
      "3 variaciones de gancho (primeros 3s) para anuncios",
      "Audio multicapa, colorimetría y portadas optimizadas",
      "Sesión mensual de dirección creativa y revisión de retorno",
    ],
    features_en: [
      "12 commercial edits per month in DaVinci Resolve",
      "3 extra hook variations (first 3s) for paid ads",
      "Layered sound design, grade & custom thumbnails",
      "Monthly creative direction & ROI review call",
    ],
  },
  {
    id: "plan-marca-total",
    sort_order: 6,
    billing_kind: "monthly",
    is_popular: 0,
    published: 1,
    name_es: "Partner Creativo",
    name_en: "Creative Partner",
    desc_es: "Tu dirección creativa en video, web y diseño sin pagar nómina ni agencia inflada.",
    desc_en: "Your dedicated video, web & brand direction without full-time payroll or agency bloat.",
    price_cop: 2890000,
    price_usd: 850,
    period_es: "mes aprox.",
    period_en: "approx. / month",
    features_es: [
      "12 videos comerciales + hasta 8 piezas gráficas/empaques",
      "Actualizaciones y mejoras de tu web (hasta 4 h/mes)",
      "Creativos mensuales listos para campañas de Meta/TikTok",
      "Prioridad directa en agenda y entregas ágiles",
    ],
    features_en: [
      "12 commercial videos + up to 8 graphic/packaging assets",
      "Ongoing website updates & optimizations (up to 4h/mo)",
      "Monthly ad-ready campaign creatives for Meta/TikTok",
      "Priority scheduling & direct 1-on-1 turnaround",
    ],
  },
];

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function formatISODate(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/**
 * Generates realistic default availability for the next 45 days (Mon–Sat)
 * whenever the admin hasn't explicitly overridden a date in D1.
 */
export function buildDefaultAvailability(referenceDate = new Date()): AvailabilityDay[] {
  const days: AvailabilityDay[] = [];
  const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());

  for (let offset = 1; offset <= 45; offset++) {
    const d = new Date(start);
    d.setDate(start.getDate() + offset);
    const dow = d.getDay(); // 0 Sun, 6 Sat
    if (dow === 0) continue; // Sundays closed by default

    const iso = formatISODate(d);
    if (dow === 6) {
      days.push({
        date: iso,
        status: "limited",
        modes: "in_person,video",
        slots: "10:00,11:30",
        note_es: "Pocos horarios disponibles para reunirnos.",
        note_en: "Limited slots available to meet.",
      });
    } else if (offset % 7 === 3) {
      days.push({
        date: iso,
        status: "limited",
        modes: "video",
        slots: "15:00,17:00",
        note_es: "Pocos horarios disponibles para reunirnos.",
        note_en: "Limited slots available to meet.",
      });
    } else {
      days.push({
        date: iso,
        status: "open",
        modes: "in_person,video",
        slots: "09:30,11:30,15:00,17:00",
        note_es: "Horarios disponibles para reunirnos.",
        note_en: "Open slots available to meet.",
      });
    }
  }
  return days;
}
