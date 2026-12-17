"use client";

import { useEffect, useState } from "react";
import NumberFlow from "@number-flow/react";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Film,
  Globe,
  Package,
  Palette,
  Send,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/ui/johelo-kinetic-hero";
import { MobileBottomDock } from "@/components/ui/mobile-bottom-dock";
import { PricingSection } from "@/components/ui/pricing";
import { TransformBox } from "@/components/ui/brutalist-motifs";
import { JoheloLogo } from "@/components/ui/johelo-logo";
import { CATEGORY_LABELS } from "@/lib/i18n";
import type { Lang, PortfolioPayload } from "@/lib/types";

interface SinglePieceOffer {
  id: string;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
  priceCop: number | null;
  priceUsd: number | null;
  unitEs: string;
  unitEn: string;
  serviceEs: string;
  serviceEn: string;
  deliverablesEs: string[];
  deliverablesEn: string[];
}

const SINGLE_PIECES: SinglePieceOffer[] = [
  {
    id: "piece-video",
    titleEs: "Edición de Reel / Anuncio (DaVinci)",
    titleEn: "Single Commercial Reel Edit",
    descEs: "Piezas puntuales editadas en DaVinci Resolve Studio con ritmo de retención, color y diseño sonoro SFX.",
    descEn: "Standalone reels and ad cuts edited in DaVinci Resolve Studio with retention pacing, grade, and layered SFX.",
    priceCop: 190000,
    priceUsd: 55,
    unitEs: "/ video",
    unitEn: "/ video",
    serviceEs: "Edición de Video Comercial",
    serviceEn: "Commercial Video Editing",
    deliverablesEs: ["DaVinci Resolve Studio", "Audio SFX + colorimetría", "Subtítulos dinámicos + 2 ajustes"],
    deliverablesEn: ["DaVinci Resolve Studio", "Layered SFX + color grade", "Dynamic captions + 2 revisions"],
  },
  {
    id: "piece-logo",
    titleEs: "Logotipo Artesanal (100% Humano)",
    titleEn: "Handcrafted Logo Mark",
    descEs: "Construcción vectorial original desde cero, sin plantillas ni IA, lista para registro, bordado e imprenta.",
    descEn: "100% human vector mark construction built from scratch for print, embroidery, signage, and web.",
    priceCop: 650000,
    priceUsd: 190,
    unitEs: "/ proyecto",
    unitEn: "/ project",
    serviceEs: "Logotipos Artesanales",
    serviceEn: "Handcrafted Logos",
    deliverablesEs: ["2 rutas conceptuales", "Vectores editables (.AI / .SVG)", "Cesión total de derechos"],
    deliverablesEn: ["2 concept directions", "Editable vectors (.AI / .SVG)", "Full rights transfer"],
  },
  {
    id: "piece-identity",
    titleEs: "Identidad Visual Completa",
    titleEn: "Complete Brand Identity",
    descEs: "Logotipo + paleta cromática RGB/CMYK, tipografía, guía de uso, sello para empaques y kit para tus 4 redes.",
    descEn: "Logo mark + RGB/CMYK color palette, typography, usage guide, packaging stamp, and 4-channel social kit.",
    priceCop: 1390000,
    priceUsd: 400,
    unitEs: "/ marca",
    unitEn: "/ brand",
    serviceEs: "Identidad Corporativa",
    serviceEn: "Brand Identity Systems",
    deliverablesEs: ["Logo vectorial + variantes", "Manual de uso RGB y CMYK", "Kit de perfiles + sello físico"],
    deliverablesEn: ["Vector logo + lockups", "RGB & CMYK brand guide", "Social profiles + box stamp"],
  },
  {
    id: "piece-packaging",
    titleEs: "Empaques, Cajas & Preprensa CMYK",
    titleEn: "Packaging, Boxes & CMYK Prepress",
    descEs: "Diseño gráfico y plano de troquel para cajas, bolsas, etiquetas o cintas listo para enviar directo a imprenta.",
    descEn: "Graphic design and structural dielines for boxes, mailers, labels, or tape calibrated for real print production.",
    priceCop: 580000,
    priceUsd: 170,
    unitEs: "/ referencia",
    unitEn: "/ SKU",
    serviceEs: "Empaques, Cajas & Sobres",
    serviceEn: "Packaging, Boxes & Envelopes",
    deliverablesEs: ["Plano de troquel y sangrados", "Perfil de color CMYK real", "Arte final listo para imprenta"],
    deliverablesEn: ["Custom dieline & bleeds", "Calibrated CMYK color", "Press-ready production files"],
  },
  {
    id: "piece-print",
    titleEs: "Pendones, Avisos & Papelería POP",
    titleEn: "Banners, Signage & Print POP",
    descEs: "Gran formato exterior, etiquetas colgantes, stickers troquelados, sellos y tarjetas con color calibrado en calle.",
    descEn: "Outdoor large-format banners, hangtags, die-cut decals, stamps, and cards with true outdoor color accuracy.",
    priceCop: 260000,
    priceUsd: 75,
    unitEs: "/ pieza",
    unitEn: "/ piece",
    serviceEs: "Gran Formato & Pendones",
    serviceEn: "Signage & Large Format",
    deliverablesEs: ["Resolución real gran formato", "Colorimetría exterior CMYK", "Archivo listo para plotter/corte"],
    deliverablesEn: ["True large-format resolution", "Outdoor CMYK accuracy", "Plotter & die-cut ready"],
  },
  {
    id: "piece-custom",
    titleEs: "Cotización 100% a tu Medida",
    titleEn: "100% Custom Scope",
    descEs: "Combinamos exactamente las piezas web, video o imprenta que hoy te devuelven clientes según tu presupuesto real.",
    descEn: "We combine only the exact web, video, or print deliverables that maximize ROI for your current stage.",
    priceCop: null,
    priceUsd: null,
    unitEs: "según alcance",
    unitEn: "custom scope",
    serviceEs: "Ruta de Inversión Inteligente",
    serviceEn: "Smart Creative Roadmap",
    deliverablesEs: ["Diagnóstico directo conmigo", "Presupuesto sin rellenos", "Entrega flexible por etapas"],
    deliverablesEn: ["Direct 1-on-1 discovery", "Zero-fluff proposal", "Flexible staged delivery"],
  },
];

export const PRICING_FAQS = {
  es: [
    {
      q: "¿Los precios son fijos o se ajustan a mi proyecto?",
      a: "Son valores de referencia reales basados en el mercado colombiano para que ubiques tu inversión desde el primer minuto. En nuestra reunión ajustamos el alcance exacto (ni cobros inflados ni funciones que no necesitas).",
    },
    {
      q: "¿Cómo se maneja el pago y cuánto tarda una página web?",
      a: "Trabajamos normalmente con 50% de anticipo para arrancar y 50% contra entrega aprobada. Una Landing de Conversión toma de 5 a 8 días hábiles y una Web de Ventas con panel admin entre 10 y 15 días hábiles.",
    },
    {
      q: "¿Qué incluye el dominio, hosting y mantenimiento de la web?",
      a: "Tu sitio se despliega en infraestructura moderna (Cloudflare) sin mensualidades costosas de Wix o Shopify. Solo pagas tu dominio anual (~$45.000 COP/año) y tú mismo puedes editar proyectos, textos y precios desde tu panel privado.",
    },
    {
      q: "¿Cómo funcionan los paquetes mensuales de edición de Reels?",
      a: "Tú envías tus grabaciones en bruto (celular o cámara) y yo me encargo del ritmo, diseño sonoro SFX, colorimetría en DaVinci Resolve y subtítulos listos para publicar o pautar en Instagram, TikTok, Facebook y YouTube.",
    },
    {
      q: "¿Atiendes solo en Bucaramanga o también en otras ciudades y países?",
      a: "Atiendo reuniones presenciales en Bucaramanga y área metropolitana, y trabajo de forma remota por videollamada con emprendedores y marcas en toda Colombia, Latinoamérica, Estados Unidos y Europa.",
    },
  ],
  en: [
    {
      q: "Are these prices fixed or tailored to my scope?",
      a: "They are honest starting benchmarks so you can frame your budget upfront. During our call we lock the exact deliverables—no bloated agency retainers or features you don't need.",
    },
    {
      q: "How do payments and web turnaround timelines work?",
      a: "Projects typically start with a 50% deposit and 50% upon approved launch. A Conversion Landing ships in 5–8 business days; a full Sales Website with custom Admin ships in 10–15 business days.",
    },
    {
      q: "Do I have to pay expensive monthly website platform fees?",
      a: "No. Your site runs on modern Cloudflare edge infrastructure with zero Wix/Shopify monthly lock-in—you only renew your own domain (~$11/year) and edit content yourself from your private admin console.",
    },
    {
      q: "How do monthly Reels & video editing packs work?",
      a: "You send your raw clips (phone or camera) and I handle retention pacing, layered SFX sound design, DaVinci Resolve color grading, and kinetic captions ready for organic posts or paid ads.",
    },
    {
      q: "Where are you based and do you work internationally?",
      a: "I'm based in Bucaramanga, Colombia for in-person meetings, and work remotely via video call with founders and brands across the US, Latin America, and Europe.",
    },
  ],
};

export function PlansPageExperience({
  initialData,
  initialLang = "es",
}: {
  initialData: PortfolioPayload;
  initialLang?: Lang;
}) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [currency, setCurrency] = useState<"COP" | "USD">(initialLang === "en" ? "USD" : "COP");
  const [mounted, setMounted] = useState(false);

  // Secondary Quick-Quote form state (direct project request without picking a calendar slot)
  const [qName, setQName] = useState("");
  const [qContact, setQContact] = useState("");
  const [qService, setQService] = useState("Página Web / Landing");
  const [qBudget, setQBudget] = useState("");
  const [qNotes, setQNotes] = useState("");
  const [qSubmitting, setQSubmitting] = useState(false);
  const [qError, setQError] = useState("");

  const isEs = lang === "es";
  const { settings, plans, services } = initialData;

  const handleQuickQuote = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!qName.trim() || !qContact.trim()) {
      setQError(isEs ? "Escribe tu nombre y tu WhatsApp o correo." : "Enter your name and contact.");
      return;
    }
    setQSubmitting(true);
    setQError("");
    try {
      const res = await fetch("/api/public/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: qName.trim(),
          client_contact: qContact.trim(),
          service_interest: qService,
          plan_name: isEs ? "Cotización rápida" : "Quick Quote",
          meeting_mode: "video",
          requested_date: isEs ? "Cotización rápida" : "Quick quote",
          requested_slot: isEs ? "Sin hora fija" : "Flexible",
          budget_range: qBudget.trim(),
          notes: qNotes.trim(),
          lang,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        chatUrl?: string;
        roomUrl?: string;
        error?: string;
      };
      const targetUrl = json.chatUrl || json.roomUrl;
      if (!res.ok || !targetUrl) {
        setQError(json.error || (isEs ? "No se pudo registrar. Intenta de nuevo." : "Could not submit."));
        return;
      }
      window.location.href = targetUrl;
    } catch {
      setQError(isEs ? "Error de conexión." : "Connection error.");
    } finally {
      setQSubmitting(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem("johelo_lang");
      if (saved === "es" || saved === "en") {
        setLang(saved);
        setCurrency(saved === "en" ? "USD" : "COP");
      }
    } catch {
      // ignore
    }
  }, []);

  const handleToggleLang = (next: Lang) => {
    setLang(next);
    setCurrency(next === "en" ? "USD" : "COP");
    document.documentElement.lang = next;
    try {
      localStorage.setItem("johelo_lang", next);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen w-full bg-johelo-ink text-johelo-paper">
      <SiteHeader
        lang={lang}
        onToggleLang={handleToggleLang}
        brand={settings.brand_name}
        activePath="/planes"
        theme="dark"
      />

      <PricingSection
        plans={plans}
        lang={lang}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      {/* Unified Individual Services Section — LIVE synced with /admin -> Servicios individuales! */}
      <section className="w-full bg-johelo-ink px-4 pt-4 pb-14 text-johelo-paper sm:px-6 sm:pt-6 sm:pb-20 md:px-10 md:pb-28">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-t border-johelo-paper/10 pt-10 sm:mb-8 sm:pt-12">
            <div className="min-w-0 max-w-2xl">
              <h2
                className="font-display m-0 min-w-0 text-[clamp(1.55rem,5.5vw,2.9rem)] leading-[1.04] font-black tracking-[-0.03em] text-johelo-paper uppercase"
                style={{ overflowWrap: "break-word" }}
              >
                {isEs ? "O CONTRATA POR PIEZA." : "OR BOOK INDIVIDUAL PIECES."}
              </h2>
              <p className="mt-2 mb-0 text-[14px] leading-relaxed text-johelo-paper/65 sm:mt-2.5 sm:text-[15px]">
                {isEs
                  ? "No necesitas un paquete entero. Elige exactamente la pieza que necesitas hoy."
                  : "No bundle needed. Pick the exact deliverable that moves your brand forward today."}
              </p>
            </div>

            <span className="text-xs font-medium text-johelo-paper/50">
              {isEs ? `Valores aproximados en ${currency}` : `Approximate starting rates in ${currency}`}
            </span>
          </div>

          {/* Mobile-only iOS 16 Inset Grouped List (DetailedTableView · Dark · Large adapted to Johelo) */}
          <div className="overflow-hidden rounded-[20px] border border-white/10 bg-johelo-ink-soft/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] md:hidden">
            {(services && services.length > 0
              ? services.map((srv) => ({
                  id: srv.id,
                  category: srv.category,
                  isPrimary: srv.is_primary === 1,
                  title: isEs ? srv.title_es : srv.title_en,
                  desc: isEs ? srv.note_es : srv.note_en,
                  priceLabel:
                    (currency === "COP"
                      ? srv.price_hint_es || srv.price_hint_en
                      : srv.price_hint_en || srv.price_hint_es) ||
                    (isEs ? "A medida" : "Custom"),
                  href: `/agendar?service=${encodeURIComponent(isEs ? srv.title_es : srv.title_en)}&plan=${encodeURIComponent(isEs ? srv.title_es : srv.title_en)}`,
                }))
              : SINGLE_PIECES.map((piece) => {
                  const title = isEs ? piece.titleEs : piece.titleEn;
                  const amount = currency === "COP" ? piece.priceCop : piece.priceUsd;
                  return {
                    id: piece.id,
                    category:
                      piece.id === "piece-video"
                        ? ("video" as const)
                        : piece.id === "piece-packaging" || piece.id === "piece-print"
                          ? ("packaging" as const)
                          : piece.id === "piece-logo" || piece.id === "piece-identity"
                            ? ("identity" as const)
                            : ("web" as const),
                    isPrimary: piece.id === "piece-video",
                    title,
                    desc: isEs ? piece.descEs : piece.descEn,
                    priceLabel:
                      amount !== null
                        ? new Intl.NumberFormat(currency === "COP" ? "es-CO" : "en-US", {
                            style: "currency",
                            currency,
                            maximumFractionDigits: 0,
                          }).format(amount)
                        : isEs
                          ? "A medida"
                          : "Custom",
                    href: `/agendar?service=${encodeURIComponent(isEs ? piece.serviceEs : piece.serviceEn)}&plan=${encodeURIComponent(title)}`,
                  };
                })
            ).map((row, idx, arr) => {
              const Icon =
                row.category === "video"
                  ? Film
                  : row.category === "web"
                    ? Globe
                    : row.category === "identity"
                      ? Palette
                      : row.category === "packaging"
                        ? Package
                        : Sparkles;
              const badgeTone =
                row.category === "video"
                  ? "bg-johelo-orange/18 text-johelo-orange border-johelo-orange/30"
                  : row.category === "web"
                    ? "bg-johelo-paper/12 text-johelo-paper border-johelo-paper/20"
                    : row.category === "identity"
                      ? "bg-johelo-green/18 text-johelo-green border-johelo-green/30"
                      : "bg-johelo-gold/18 text-johelo-gold border-johelo-gold/30";

              return (
                <div key={row.id}>
                  <a
                    href={row.href}
                    className="flex min-h-[68px] items-center gap-3.5 px-4 py-3.5 text-johelo-paper no-underline transition-colors active:bg-white/[0.06]"
                  >
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${badgeTone}`}
                      aria-hidden="true"
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="m-0 truncate text-[14.5px] font-semibold tracking-[-0.015em] text-johelo-paper">
                          {row.title}
                        </h3>
                        {row.isPrimary && (
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-johelo-orange"
                            aria-label={isEs ? "Servicio estrella" : "Top pick"}
                          />
                        )}
                      </div>
                      {row.desc && (
                        <p className="m-0 mt-0.5 line-clamp-1 text-[12px] text-johelo-paper/58">
                          {row.desc}
                        </p>
                      )}
                      <p className="font-mono-tech m-0 mt-1 text-[11.5px] font-bold text-johelo-orange tabular-nums">
                        {row.priceLabel}
                      </p>
                    </div>

                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-johelo-paper/35"
                      aria-hidden="true"
                    />
                  </a>
                  {idx < arr.length - 1 && (
                    <div aria-hidden="true" className="ml-[68px] h-px bg-white/[0.08]" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Editorial Rows (Untouched on >= 768px) */}
          <div className="hidden space-y-4 md:block">
            {services && services.length > 0
              ? services.map((srv) => {
                  const title = isEs ? srv.title_es : srv.title_en;
                  const desc = isEs ? srv.note_es : srv.note_en;
                  const priceHint =
                    currency === "COP"
                      ? srv.price_hint_es || srv.price_hint_en
                      : srv.price_hint_en || srv.price_hint_es;
                  const catLabel = CATEGORY_LABELS[lang][srv.category];
                  const href = `/agendar?service=${encodeURIComponent(title)}&plan=${encodeURIComponent(title)}`;

                  return (
                    <article
                      key={srv.id}
                      className="group relative flex flex-col justify-between gap-4 rounded-[20px] border border-johelo-paper/12 bg-johelo-ink-soft/90 px-5 py-5 transition-colors duration-200 hover:border-johelo-orange/55 sm:gap-6 sm:rounded-[24px] sm:px-8 sm:py-7 lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-2">
                          <span className="font-mono-tech rounded-full border border-johelo-paper/14 px-2.5 py-0.5 text-[10px] font-bold text-johelo-paper/65">
                            {catLabel}
                          </span>
                          {srv.is_primary === 1 && (
                            <span className="font-mono-tech rounded-full bg-johelo-orange/18 px-2.5 py-0.5 text-[10px] font-bold text-johelo-orange">
                              {isEs ? "Servicio estrella" : "Top pick"}
                            </span>
                          )}
                        </div>
                        <h3 className="m-0 text-lg font-semibold tracking-[-0.02em] text-johelo-orange sm:text-2xl">
                          {title}
                        </h3>
                        {desc && (
                          <p className="mt-1.5 mb-0 max-w-[58ch] text-[13.5px] leading-relaxed text-johelo-paper/72 sm:text-[15px]">
                            {desc}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-stretch justify-between gap-3 border-t border-johelo-paper/10 pt-4 sm:flex-row sm:items-center lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                        <div className="tabular-nums lg:text-right">
                          <span className="text-xl font-bold tracking-[-0.025em] text-johelo-paper sm:text-2xl">
                            {priceHint || (isEs ? "A tu medida" : "Custom quote")}
                          </span>
                        </div>

                        <a
                          href={href}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-johelo-paper px-6 text-sm font-semibold text-johelo-ink no-underline transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                        >
                          <span>{isEs ? "Reunirnos" : "Let's meet"}</span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })
              : SINGLE_PIECES.map((piece) => {
                  const title = isEs ? piece.titleEs : piece.titleEn;
                  const desc = isEs ? piece.descEs : piece.descEn;
                  const unit = isEs ? piece.unitEs : piece.unitEn;
                  const service = isEs ? piece.serviceEs : piece.serviceEn;
                  const deliverables = isEs ? piece.deliverablesEs : piece.deliverablesEn;
                  const amount = currency === "COP" ? piece.priceCop : piece.priceUsd;
                  const href = `/agendar?service=${encodeURIComponent(service)}&plan=${encodeURIComponent(title)}`;

                  return (
                    <article
                      key={piece.id}
                      className="group relative flex flex-col justify-between gap-6 rounded-[24px] border border-johelo-paper/12 bg-johelo-ink-soft/90 px-5 py-5 transition-colors duration-200 hover:border-johelo-orange/55 sm:px-8 sm:py-7 lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="m-0 text-xl font-semibold tracking-[-0.02em] text-johelo-orange sm:text-2xl">
                          {title}
                        </h3>
                        <p className="mt-1.5 mb-0 max-w-[58ch] text-[14px] leading-relaxed text-johelo-paper/70 sm:text-[15px]">
                          {desc}
                        </p>

                        <ul className="m-0 mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 list-none p-0 text-[13px] font-medium text-johelo-paper/85">
                          {deliverables.map((feat) => (
                            <li key={feat} className="inline-flex items-center gap-2">
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-johelo-green"
                                aria-hidden="true"
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex shrink-0 flex-col items-stretch justify-between gap-4 border-t border-johelo-paper/10 pt-5 sm:flex-row sm:items-center lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                        <div className="flex items-baseline gap-1.5 tabular-nums lg:text-right">
                          {amount !== null ? (
                            <>
                              <span className="mr-1 text-xs font-medium text-johelo-paper/50">
                                {isEs ? "Desde" : "From"}
                              </span>
                              <span className="text-3xl font-bold tracking-[-0.03em] text-johelo-paper sm:text-4xl">
                                {mounted ? (
                                  <NumberFlow
                                    value={amount}
                                    locales={currency === "COP" ? "es-CO" : "en-US"}
                                    format={{
                                      style: "currency",
                                      currency,
                                      maximumFractionDigits: 0,
                                    }}
                                  />
                                ) : (
                                  new Intl.NumberFormat(currency === "COP" ? "es-CO" : "en-US", {
                                    style: "currency",
                                    currency,
                                    maximumFractionDigits: 0,
                                  }).format(amount)
                                )}
                              </span>
                              <span className="text-xs font-medium text-johelo-paper/55">{unit}</span>
                            </>
                          ) : (
                            <span className="text-2xl font-bold tracking-[-0.025em] text-johelo-paper sm:text-3xl">
                              {isEs ? "A tu medida" : "Custom quote"}
                            </span>
                          )}
                        </div>

                        <a
                          href={href}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-johelo-paper px-6 text-sm font-semibold text-johelo-ink no-underline transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                        >
                          <span>{isEs ? "Reunirnos" : "Let's meet"}</span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })}
          </div>
          {/* High-intent SEO FAQ Accordion (synced with FAQPage JSON-LD in /planes) */}
          <section
            aria-labelledby="faq-heading"
            className="mt-16 border-t border-johelo-paper/10 pt-12"
          >
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <h2
                id="faq-heading"
                className="font-display m-0 text-[clamp(1.5rem,3.4vw,2.3rem)] leading-[1.06] font-black tracking-[-0.025em] text-johelo-paper uppercase"
              >
                {isEs ? "PREGUNTAS FRECUENTES." : "FREQUENT QUESTIONS."}
              </h2>
              <span className="font-mono-tech text-xs text-johelo-paper/55">
                {isEs ? "Claridad antes de invertir" : "Clear answers before you invest"}
              </span>
            </div>

            <div className="divide-y divide-johelo-paper/12 border-y border-johelo-paper/12">
              {PRICING_FAQS[lang].map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15.5px] font-semibold text-johelo-paper transition-colors hover:text-johelo-orange [&::-webkit-details-marker]:hidden">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="font-mono-tech shrink-0 text-lg leading-none text-johelo-orange transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 mb-0 max-w-[74ch] text-[14px] leading-relaxed text-johelo-paper/72">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </section>

          {/* Secondary Lead Path: Cotización Rápida (without picking a calendar hour) */}
          <section
            id="cotizar"
            className="mt-14 rounded-[28px] border border-johelo-paper/14 bg-johelo-ink-soft p-6 sm:p-10"
          >
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
              <div className="min-w-0">
                <span className="font-mono-tech text-xs font-semibold text-johelo-orange">
                  {isEs ? "Cotización rápida · Sin agendar hora" : "Quick quote · No call needed"}
                </span>
                <h2 className="font-display mt-2.5 mb-0 text-[clamp(1.55rem,3.6vw,2.45rem)] leading-[1.06] font-black tracking-[-0.025em] uppercase">
                  {isEs ? (
                    <>
                      ¿YA SABES QUÉ{" "}
                      <TransformBox className="text-johelo-orange">NECESITAS?</TransformBox>
                    </>
                  ) : (
                    <>
                      KNOW WHAT YOU{" "}
                      <TransformBox className="text-johelo-orange">NEED?</TransformBox>
                    </>
                  )}
                </h2>
                <p className="mt-3 mb-0 max-w-[44ch] text-[14.5px] leading-relaxed text-johelo-paper/70">
                  {isEs
                    ? "Déjame tus datos y tu idea en 15 segundos. Se abre tu sala privada con chat para enviarme referencias y recibir propuesta a tu medida."
                    : "Drop your details in 15 seconds. Your private chat room opens right away to share references and receive a custom proposal."}
                </p>
              </div>

              <form onSubmit={handleQuickQuote} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  value={qName}
                  onChange={(e) => setQName(e.target.value)}
                  placeholder={isEs ? "Tu nombre o negocio *" : "Your name or brand *"}
                  className="h-12 rounded-xl border border-johelo-paper/14 bg-johelo-ink px-3.5 text-[16px] text-johelo-paper placeholder:text-johelo-paper/40 sm:h-11 sm:text-sm"
                />
                <input
                  required
                  value={qContact}
                  onChange={(e) => setQContact(e.target.value)}
                  placeholder={isEs ? "Tu WhatsApp o correo *" : "WhatsApp or email *"}
                  className="h-12 rounded-xl border border-johelo-paper/14 bg-johelo-ink px-3.5 text-[16px] text-johelo-paper placeholder:text-johelo-paper/40 sm:h-11 sm:text-sm"
                />
                <select
                  aria-label={isEs ? "Tipo de proyecto" : "Project type"}
                  value={qService}
                  onChange={(e) => setQService(e.target.value)}
                  className="h-12 rounded-xl border border-johelo-paper/14 bg-johelo-ink px-3.5 text-[16px] text-johelo-paper sm:h-11 sm:text-sm"
                >
                  <option value="Página Web / Landing">{isEs ? "Página Web / Tienda" : "Website / Store"}</option>
                  <option value="Edición de Video / Reels">{isEs ? "Edición de Video / Reels" : "Video / Reels"}</option>
                  <option value="Identidad & Logotipo">{isEs ? "Identidad & Logotipo" : "Brand & Logo"}</option>
                  <option value="Empaques & Impresión">{isEs ? "Empaques & Impresión" : "Packaging & Print"}</option>
                  <option value="Combo a medida">{isEs ? "Combo Web + Video + Marca" : "Custom Bundle"}</option>
                </select>
                <input
                  value={qBudget}
                  onChange={(e) => setQBudget(e.target.value)}
                  placeholder={isEs ? "Presupuesto aprox. (opcional)" : "Approx. budget (optional)"}
                  className="h-12 rounded-xl border border-johelo-paper/14 bg-johelo-ink px-3.5 text-[16px] text-johelo-paper placeholder:text-johelo-paper/40 sm:h-11 sm:text-sm"
                />
                <textarea
                  rows={3}
                  value={qNotes}
                  onChange={(e) => setQNotes(e.target.value)}
                  placeholder={
                    isEs
                      ? "Cuéntame qué quieres lograr o pega un enlace de referencia (opcional)…"
                      : "Tell me your goal or paste a reference link (optional)…"
                  }
                  className="rounded-xl border border-johelo-paper/14 bg-johelo-ink p-3.5 text-[16px] text-johelo-paper placeholder:text-johelo-paper/40 sm:col-span-2 sm:text-sm"
                />
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-snug text-johelo-paper/68 sm:col-span-2">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 accent-johelo-orange"
                  />
                  <span>
                    {isEs ? (
                      <>
                        Autorizo el tratamiento de mis datos solo para responder mi cotización (
                        <a
                          href="/privacidad"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-johelo-orange underline"
                        >
                          Política de Privacidad
                        </a>
                        ).
                      </>
                    ) : (
                      <>
                        I agree to process my contact details solely to reply to my quote (
                        <a
                          href="/privacidad"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-johelo-orange underline"
                        >
                          Privacy Policy
                        </a>
                        ).
                      </>
                    )}
                  </span>
                </label>
                {qError && (
                  <p className="m-0 text-xs font-semibold text-johelo-orange sm:col-span-2">
                    {qError}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 sm:col-span-2">
                  <a
                    href="/agendar"
                    className="text-xs font-semibold text-johelo-paper/65 underline underline-offset-4 hover:text-johelo-orange"
                  >
                    {isEs ? "Prefiero elegir hora en el calendario" : "I prefer picking a meeting slot"}
                  </a>
                  <button
                    type="submit"
                    disabled={qSubmitting}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-johelo-orange px-6 text-sm font-bold whitespace-nowrap text-johelo-ink transition-opacity hover:opacity-92"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {qSubmitting
                        ? isEs
                          ? "Abriendo sala…"
                          : "Opening room…"
                        : isEs
                        ? "Cotizar y abrir chat"
                        : "Request quote & open chat"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      </section>

      <footer className="border-t border-johelo-paper/12 bg-johelo-footer px-4 pt-8 pb-24 text-johelo-paper/68 sm:px-6 md:px-10 md:pb-8">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4">
          <a
            href="/"
            className="inline-flex items-center gap-2.5 text-[13px] font-semibold text-johelo-paper no-underline"
          >
            <JoheloLogo className="h-6 w-auto text-johelo-orange" />
            <span>{settings.brand_name}</span>
          </a>
          <div className="flex items-center gap-4">
            <a
              href="/privacidad"
              className="text-[12.5px] font-medium text-johelo-paper/60 no-underline hover:text-johelo-orange"
            >
              {isEs ? "Privacidad" : "Privacy"}
            </a>
            <a
              href="/agendar"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-johelo-orange no-underline hover:underline"
            >
              <span>{isEs ? "Vamos a reunirnos" : "Let's meet"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      <MobileBottomDock lang={lang} activePath="/planes" />
    </div>
  );
}

export default PlansPageExperience;
