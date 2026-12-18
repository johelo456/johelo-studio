import type { Lang, MeetingMode, ProjectCategory, SiteSettings } from "./types";

export const CATEGORY_LABELS: Record<Lang, Record<ProjectCategory, string>> = {
  es: {
    web: "Página Web",
    video: "Edición de Video",
    identity: "Identidad & Logo",
    packaging: "Empaques & Impresión",
  },
  en: {
    web: "Web Design",
    video: "Video Editing",
    identity: "Brand & Logo",
    packaging: "Packaging & Print",
  },
};

export const UI_COPY = {
  es: {
    nav: {
      work: "Proyectos",
      services: "Servicios",
      about: "Estudio",
      book: "Agenda",
    },
    hero: {
      scrollHint: "Desliza para ver trabajos",
      mobileHint: "Desliza los casos reales",
      projectsCountSuffix: "proyectos reales",
      tapToInspect: "Toca cualquier proyecto para ver el caso",
      secondaryCta: "Ver trabajos",
      badgeLocal: "Bucaramanga & Global",
    },
    pillars: {
      heading: "Dos motores para hacer crecer tu negocio",
      sub: "En vez de pagar precios inflados de agencia o improvisar con plantillas lentas, invertimos tu presupuesto en las dos piezas que más clientes traen hoy — respaldadas por identidad humana y dominio real de impresión.",
      webTag: "Prioridad 1 · Captación 24/7",
      webTitle: "Páginas Web Ultrarrápidas",
      webDesc:
        "Diseñadas para cargar al instante incluso en celulares antiguos con datos móviles. Estructura clara para pauta, catálogo administrable y conexión directa a WhatsApp.",
      webPoints: [
        "Adaptación milimétrica desde celulares de 320px hasta monitores grandes",
        "Pensadas para recibir tráfico de anuncios sin perder clientes por carga lenta",
        "Tú mismo editas textos, proyectos o precios cuando quieras",
      ],
      videoTag: "Prioridad 2 · Atención & Ventas",
      videoTitle: "Edición de Video Comercial",
      videoDesc:
        "Reels, comerciales y anuncios editados en DaVinci Resolve Studio con ritmo real, diseño sonoro multicapa y color calibrado para frenar el scroll.",
      videoPoints: [
        "Ganchos en los primeros 3 segundos pensados para pauta y orgánico",
        "Subtítulos dinámicos, mezcla de audio profesional y entrega lista para publicar",
        "Opciones flexibles por pieza puntual o paquete mensual según tu presupuesto",
      ],
      supportTitle: "Y todo respaldado por oficio gráfico 100% humano",
      supportDesc:
        "Logotipos originales, identidad corporativa, cajas, sobres, sellos y gran formato/pendones con conocimiento técnico real de preprensa y color.",
      quoteBtn: "Cotizar este servicio",
    },
    scatter: {
      title: "Capacidades.",
      hint: "Toca el fondo para mezclar o cambia a lista.",
      shuffleBtn: "Mezclar",
      scatterLabel: "Dispersar",
      listLabel: "Lista",
      selectHint: "Toca cualquier servicio para llevarlo directo a tu cita",
    },
    marquee: {
      cta: "Hablemos de tu proyecto",
    },
    about: {
      heading: "Diseño con criterio real, sin botar tu presupuesto",
      p1: "Soy Joel Molina, detrás de Johelo Studio. Combino experiencia real en diseño gráfico, impresión de empaques y edición en DaVinci Resolve con herramientas modernas de desarrollo web para avanzar rápido sin sacrificar calidad.",
      p2: "Mi trabajo no es llenarte de tecnicismos ni venderte lo más caro: es ayudarte a entrar fuerte al mundo publicitario y digital haciendo inversiones inteligentes que te devuelvan clientes.",
      stepsTitle: "Cómo trabajamos en 3 pasos claros",
      steps: [
        {
          n: "01",
          title: "Nos reunimos sin compromiso",
          desc: "Nos tomamos un café en Bucaramanga o hacemos una videollamada corta de 20 min para entender tu negocio y tu meta.",
        },
        {
          n: "02",
          title: "Plan ajustado a tu presupuesto",
          desc: "Definimos qué pieza genera retorno primero (Web, Video, Identidad o Empaque) con precio justo y fechas claras.",
        },
        {
          n: "03",
          title: "Producción rápida y lista para vender",
          desc: "Recibes tu web ultrarrápida, tus videos listos para pauta o tus artes listos para imprenta, con soporte directo conmigo.",
        },
      ],
    },
    booking: {
      heading: "Vamos a reunirnos",
      sub: "Elige una fecha disponible en el calendario para conversar sobre tu proyecto y abrir tu sala privada.",
      legendOpen: "Disponible",
      legendLimited: "Pocos cupos",
      legendToday: "Hoy",
      prevMonth: "Mes anterior",
      nextMonth: "Mes siguiente",
      weekdays: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"],
      months: [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
      ],
      inPerson: "Reunión presencial",
      videoCall: "Videollamada",
      selectSlot: "Horario disponible",
      selectMode: "Modalidad",
      selectService: "¿Qué quieres impulsar primero?",
      namePlaceholder: "Tu nombre o negocio",
      contactPlaceholder: "Tu WhatsApp o correo",
      budgetLabel: "Presupuesto aproximado (opcional)",
      budgets: [
        "Pieza puntual ($190k – $1.39M COP)",
        "Web o Lanzamiento ($1.19M – $3.29M COP)",
        "Pack mensual ($1.25M – $2.89M+ COP/mes)",
      ],
      notesPlaceholder: "Cuéntame brevemente tu idea (opcional)",
      submitBtn: "Confirmar y abrir chat",
      submitting: "Guardando solicitud...",
      successTitle: "¡Solicitud registrada!",
      successDesc: "Tu sala privada ya está abierta para seguir conversando.",
      openWhatsappAgain: "Abrir WhatsApp ahora",
      directCardTitle: "¿Prefieres ir al grano ahora mismo?",
      directCardDesc: "Escríbeme directo y cuadramos nuestra reunión esta misma semana.",
      whatsappNow: "Escribir por WhatsApp",
      emailNow: "Enviar correo",
      pickDayHint: "Toca una fecha con punto verde o amarillo para ver horarios.",
    },
    modal: {
      problem: "El reto",
      solution: "Lo que hicimos",
      result: "El resultado",
      watchVideo: "Reproducir video",
      visitLive: "Ver proyecto en vivo",
      wantSimilar: "Quiero algo así para mi marca",
      close: "Cerrar",
    },
    footer: {
      rights: "Todos los derechos reservados.",
      adminLink: "Panel Admin",
      madeForSpeed: "Optimizado para carga ultrarrápida en cualquier celular",
    },
    stickyMobileCta: "Reunirnos",
  },
  en: {
    nav: {
      work: "Work",
      services: "Services",
      about: "Studio",
      book: "Book",
    },
    hero: {
      scrollHint: "Scroll to explore work",
      mobileHint: "Swipe featured work",
      projectsCountSuffix: "selected projects",
      tapToInspect: "Tap any project to inspect the case study",
      secondaryCta: "View work",
      badgeLocal: "Bucaramanga & Worldwide",
    },
    pillars: {
      heading: "Two growth engines built to win clients",
      sub: "Skip bloated agency retainers and sluggish templates. We put your budget into the two highest-return assets today — backed by 100% human branding and print craft.",
      webTag: "Priority 1 · 24/7 Conversion",
      webTitle: "Ultra-Fast Websites",
      webDesc:
        "Built to load almost instantly even on older smartphones and mobile data. Clear sales funnel, self-editable catalog, and frictionless booking.",
      webPoints: [
        "Engineered cleanly from compact 320px phones to wide desktop monitors",
        "Built for paid ad traffic so slow load times never burn your clicks",
        "Edit your own copy, projects, and availability anytime via admin panel",
      ],
      videoTag: "Priority 2 · Attention & Sales",
      videoTitle: "Commercial Video Editing",
      videoDesc:
        "Reels, ads, and brand edits crafted in DaVinci Resolve Studio with sharp pacing, layered sound design, and color built to stop the scroll.",
      videoPoints: [
        "First-3-second hooks designed for paid social and organic retention",
        "Kinetic captions, clean audio mixing, and publish-ready exports",
        "Flexible per-project or monthly packs adapted to your real budget",
      ],
      supportTitle: "Backed by 100% human brand & print craftsmanship",
      supportDesc:
        "Original vector logos, corporate identity, custom boxes, envelopes, stamps, and outdoor banners built with real CMYK prepress mastery.",
      quoteBtn: "Request this service",
    },
    scatter: {
      title: "Capabilities.",
      hint: "Click the canvas to shuffle or switch to list.",
      shuffleBtn: "Shuffle",
      scatterLabel: "Scatter",
      listLabel: "List",
      selectHint: "Select any capability to pre-fill your meeting request",
    },
    marquee: {
      cta: "Let's build your next move",
    },
    about: {
      heading: "Real design judgment without wasting your budget",
      p1: "I'm Joel Molina, founder of Johelo Studio. I pair hands-on graphic design, print packaging, and DaVinci Resolve video editing with modern web tooling so your brand moves fast without cutting corners.",
      p2: "My job isn't to sell you overpriced fluff — it's helping ambitious founders and businesses enter advertising and digital channels smartly so every dollar comes back as clients.",
      stepsTitle: "How we work in 3 clear steps",
      steps: [
        {
          n: "01",
          title: "Quick discovery meeting",
          desc: "Meet over coffee in Bucaramanga or hop on a focused 20-minute video call to map your goals.",
        },
        {
          n: "02",
          title: "Budget-smart scope",
          desc: "We prioritize the highest-ROI piece first (Web, Video, Identity, or Packaging) with fair pricing and clear dates.",
        },
        {
          n: "03",
          title: "Fast launch, ready to sell",
          desc: "You receive an ultra-fast site, ad-ready videos, or press-ready print files — working directly with me.",
        },
      ],
    },
    booking: {
      heading: "Let's meet",
      sub: "Pick an open date on the calendar to talk through your project and open your private room.",
      legendOpen: "Available",
      legendLimited: "Limited",
      legendToday: "Today",
      prevMonth: "Previous month",
      nextMonth: "Next month",
      weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      months: [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
      ],
      inPerson: "In person (Bucaramanga)",
      videoCall: "Video call",
      selectSlot: "Open time slot",
      selectMode: "Meeting format",
      selectService: "What do you want to grow first?",
      namePlaceholder: "Your name or brand",
      contactPlaceholder: "Your WhatsApp or email",
      budgetLabel: "Estimated budget (optional)",
      budgets: [
        "Single piece ($55 – $400 USD)",
        "Growth package ($350 – $950 USD)",
        "Monthly partner ($360 – $850+ USD/mo)",
      ],
      notesPlaceholder: "Tell me briefly about your project (optional)",
      submitBtn: "Confirm & open chat",
      submitting: "Saving request...",
      successTitle: "Request logged!",
      successDesc: "Your private project room is open to continue the conversation.",
      openWhatsappAgain: "Open WhatsApp now",
      directCardTitle: "Want to talk right now?",
      directCardDesc: "Message me directly on WhatsApp or email and let's lock in a time this week.",
      whatsappNow: "Chat on WhatsApp",
      emailNow: "Send an email",
      pickDayHint: "Tap any day with a green or amber dot on the calendar to view open slots.",
    },
    modal: {
      problem: "The challenge",
      solution: "What we built",
      result: "The outcome",
      watchVideo: "Play video",
      visitLive: "Visit live site",
      wantSimilar: "I want something like this",
      close: "Close",
    },
    footer: {
      rights: "All rights reserved.",
      adminLink: "Admin Panel",
      madeForSpeed: "Engineered for instant loading on every phone",
    },
    stickyMobileCta: "Book meeting",
  },
} as const;

export function buildWhatsappUrl(
  settings: SiteSettings,
  params: {
    lang: Lang;
    service?: string;
    date?: string;
    slot?: string;
    mode?: MeetingMode;
    clientName?: string;
    budget?: string;
    notes?: string;
  }
): string {
  const digits = settings.whatsapp.replace(/[^\d]/g, "") || "573004367886";
  const isEs = params.lang === "es";
  const lines: string[] = [];

  if (isEs) {
    lines.push(`Hola Joel, vengo desde tu portfolio de ${settings.brand_name}.`);
    if (params.clientName) lines.push(`Soy ${params.clientName}.`);
    if (params.service) lines.push(`Me interesa: ${params.service}.`);
    if (params.date && params.slot) {
      const modeTxt = params.mode === "in_person" ? "Presencial en Bucaramanga" : "Videollamada";
      lines.push(`Propuesta de reunión: ${params.date} a las ${params.slot} (${modeTxt}).`);
    }
    if (params.budget) lines.push(`Etapa/Presupuesto: ${params.budget}.`);
    if (params.notes) lines.push(`Detalle: ${params.notes}`);
  } else {
    lines.push(`Hi Joel, reaching out from your ${settings.brand_name} portfolio.`);
    if (params.clientName) lines.push(`I'm ${params.clientName}.`);
    if (params.service) lines.push(`Interested in: ${params.service}.`);
    if (params.date && params.slot) {
      const modeTxt = params.mode === "in_person" ? "In person in Bucaramanga" : "Video call";
      lines.push(`Preferred meeting: ${params.date} at ${params.slot} (${modeTxt}).`);
    }
    if (params.budget) lines.push(`Scope: ${params.budget}.`);
    if (params.notes) lines.push(`Notes: ${params.notes}`);
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export type ParsedVideo =
  | { kind: "youtube"; embedUrl: string; heroEmbedUrl: string; watchUrl: string; id: string }
  | { kind: "vimeo"; embedUrl: string; watchUrl: string }
  | { kind: "iframe"; embedUrl: string; watchUrl: string }
  | { kind: "direct"; src: string; hlsSrc?: string; fastSrc?: string }
  | null;

export function deriveCloudinaryAdaptiveUrls(url: string): {
  hlsSrc?: string;
  fastSrc?: string;
} {
  if (!/res\.cloudinary\.com\/[^/]+\/video\/upload\//i.test(url)) return {};
  const clean = url.split("?")[0];
  const hasVersion = /\/video\/upload\/(?:[^/]+\/)?v\d+\//i.test(clean);
  const hlsBase = hasVersion
    ? clean.replace(/\/video\/upload\/(?:[^/]+\/)?(v\d+\/)/i, "/video/upload/sp_auto/$1")
    : clean.replace(/\/video\/upload\//i, "/video/upload/sp_auto/");
  const hlsSrc = /\.(m3u8)$/i.test(hlsBase)
    ? hlsBase
    : hlsBase.replace(/\.(mp4|mov|webm|mkv)$/i, "") + ".m3u8";

  const fastBase = hasVersion
    ? clean.replace(
        /\/video\/upload\/(?:[^/]+\/)?(v\d+\/)/i,
        "/video/upload/c_limit,w_720,f_mp4,q_auto:good,vc_auto/$1"
      )
    : clean.replace(
        /\/video\/upload\//i,
        "/video/upload/c_limit,w_720,f_mp4,q_auto:good,vc_auto/"
      );
  const fastSrc = fastBase.replace(/\.(m3u8|mov|webm|mkv)$/i, ".mp4");
  return { hlsSrc, fastSrc };
}

export function parseVideoUrl(url?: string): ParsedVideo {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // YouTube (watch, shorts, youtu.be, embed)
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      kind: "youtube",
      id,
      watchUrl: `https://youtu.be/${id}`,
      embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`,
      heroEmbedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0&modestbranding=1`,
    };
  }

  // Vimeo
  const vmMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vmMatch) {
    return {
      kind: "vimeo",
      watchUrl: trimmed,
      embedUrl: `https://player.vimeo.com/video/${vmMatch[1]}?autoplay=1&dnt=1`,
    };
  }

  // Google Drive shared video (uses your own 2TB / 5TB Google Drive with zero 100 MB limit)
  const gdriveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})/) ||
    trimmed.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{15,})/);
  if (gdriveMatch) {
    const id = gdriveMatch[1];
    return {
      kind: "iframe",
      watchUrl: `https://drive.google.com/file/d/${id}/view`,
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
    };
  }

  // Bunny Stream HLS iframe embed
  const bunnyMatch = trimmed.match(/iframe\.mediadelivery\.net\/(?:embed|play)\/(\d+)\/([a-zA-Z0-9-]+)/i);
  if (bunnyMatch) {
    return {
      kind: "iframe",
      watchUrl: trimmed,
      embedUrl: `https://iframe.mediadelivery.net/embed/${bunnyMatch[1]}/${bunnyMatch[2]}?autoplay=true&preload=true&responsive=true`,
    };
  }

  // Direct MP4 / WebM / MOV / HLS / Cloudinary / R2 CDN stream
  if (
    /^https?:\/\/.+\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(trimmed) ||
    /res\.cloudinary\.com\/.+\/video\/upload\//i.test(trimmed) ||
    trimmed.startsWith("/api/media/")
  ) {
    const adaptive = deriveCloudinaryAdaptiveUrls(trimmed);
    return {
      kind: "direct",
      src: trimmed,
      hlsSrc: /\.m3u8(\?.*)?$/i.test(trimmed) ? trimmed : adaptive.hlsSrc,
      fastSrc: adaptive.fastSrc,
    };
  }

  return null;
}

export function getPublishedLinkLabel(
  url: string | undefined,
  category: ProjectCategory,
  lang: Lang
): string {
  const isEs = lang === "es";
  const u = (url || "").trim().toLowerCase();
  if (u.includes("instagram.com")) return isEs ? "Ver en Instagram" : "View on Instagram";
  if (u.includes("tiktok.com")) return isEs ? "Ver en TikTok" : "View on TikTok";
  if (u.includes("youtube.com") || u.includes("youtu.be"))
    return isEs ? "Ver en YouTube" : "View on YouTube";
  if (u.includes("behance.net")) return isEs ? "Ver en Behance" : "View on Behance";
  if (u.includes("facebook.com") || u.includes("fb.watch"))
    return isEs ? "Ver en Facebook" : "View on Facebook";
  if (u.includes("vimeo.com")) return isEs ? "Ver en Vimeo" : "View on Vimeo";
  if (u.includes("linkedin.com")) return isEs ? "Ver en LinkedIn" : "View on LinkedIn";
  if (category === "video") return isEs ? "Ver publicación" : "View post";
  return isEs ? "Ver sitio" : "Live site";
}
