"use client";

import { useEffect, useState } from "react";
import NumberFlow from "@number-flow/react";
import { ArrowUpRight, CheckCircle2, Send } from "lucide-react";
import { SiteHeader } from "@/components/ui/johelo-kinetic-hero";
import { PricingSection } from "@/components/ui/pricing";
import { TransformBox } from "@/components/ui/brutalist-motifs";
import { JoheloLogo } from "@/components/ui/johelo-logo";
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
    id: "piece-logo",
    titleEs: "Logotipo Artesanal",
    titleEn: "Handcrafted Logo",
    descEs: "Construcción vectorial 100% humana, sin plantillas ni IA, lista para imprenta y bordado.",
    descEn: "100% human vector mark construction built cleanly for print, embroidery, and web.",
    priceCop: 380000,
    priceUsd: 110,
    unitEs: "/ pieza",
    unitEn: "/ mark",
    serviceEs: "Logotipos Artesanales",
    serviceEn: "Handcrafted Logos",
    deliverablesEs: ["Vectores editables", "Versión color y negativo", "Sello para cajas"],
    deliverablesEn: ["Editable vectors", "Color & monochrome", "Box stamp ready"],
  },
  {
    id: "piece-video",
    titleEs: "Edición de Video por Pieza",
    titleEn: "Single Commercial Edit",
    descEs: "Reels y anuncios puntuales editados en DaVinci Resolve con ritmo, color y diseño sonoro.",
    descEn: "Individual reels and ad cuts edited in DaVinci Resolve with pacing, grade, and SFX.",
    priceCop: 140000,
    priceUsd: 42,
    unitEs: "/ video",
    unitEn: "/ cut",
    serviceEs: "Edición de Video Comercial",
    serviceEn: "Commercial Video Editing",
    deliverablesEs: ["DaVinci Resolve Studio", "Diseño sonoro SFX", "Subtítulos dinámicos"],
    deliverablesEn: ["DaVinci Resolve Studio", "Layered SFX audio", "Dynamic captions"],
  },
  {
    id: "piece-packaging",
    titleEs: "Empaques, Cajas y Gran Formato",
    titleEn: "Packaging, Boxes & Signage",
    descEs: "Troqueles, etiquetas, sellos, pendones y avisos con manejo técnico real de preprensa CMYK.",
    descEn: "Dielines, labels, stamps, and outdoor banners engineered with real CMYK prepress.",
    priceCop: 240000,
    priceUsd: 70,
    unitEs: "/ pieza",
    unitEn: "/ asset",
    serviceEs: "Empaques, Cajas & Sobres",
    serviceEn: "Packaging, Boxes & Envelopes",
    deliverablesEs: ["Troquel a medida", "Perfil CMYK real", "Arte final de imprenta"],
    deliverablesEn: ["Custom dieline", "Calibrated CMYK", "Press-ready files"],
  },
  {
    id: "piece-custom",
    titleEs: "Cotización 100% a tu Medida",
    titleEn: "100% Custom Scope",
    descEs: "Combinamos exactamente las piezas que hoy te devuelven clientes según tu presupuesto real.",
    descEn: "We combine only the exact web, video, or print pieces that bring ROI for your stage.",
    priceCop: null,
    priceUsd: null,
    unitEs: "según alcance",
    unitEn: "custom scope",
    serviceEs: "Ruta de Inversión Inteligente",
    serviceEn: "Smart Creative Roadmap",
    deliverablesEs: ["Diagnóstico directo", "Presupuesto sin rellenos", "Entrega por etapas"],
    deliverablesEn: ["Direct discovery", "Zero-fluff quote", "Staged delivery"],
  },
];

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
  const { settings, plans } = initialData;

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

      {/* Unified Wide Horizontal Monolith Rows for Single-Piece Services (matches full studio craft & live COP/USD sync) */}
      <section className="w-full bg-johelo-ink px-4 pt-6 pb-20 text-johelo-paper sm:px-6 md:px-10 md:pb-28">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-t border-johelo-paper/10 pt-12">
            <div className="min-w-0 max-w-2xl">
              <h2
                className="font-display m-0 min-w-0 text-[clamp(1.7rem,4.2vw,2.9rem)] leading-[1.04] font-black tracking-[-0.03em] text-johelo-paper uppercase"
                style={{ overflowWrap: "break-word" }}
              >
                {isEs ? "O CONTRATA POR PIEZA." : "OR BOOK INDIVIDUAL PIECES."}
              </h2>
              <p className="mt-2.5 mb-0 text-[15px] leading-relaxed text-johelo-paper/65">
                {isEs
                  ? "No necesitas un paquete entero. Elige exactamente la pieza que necesitas hoy."
                  : "No bundle needed. Pick the exact deliverable that moves your brand forward today."}
              </p>
            </div>

            <span className="text-xs font-medium text-johelo-paper/50">
              {isEs ? `Valores aproximados en ${currency}` : `Approximate starting rates in ${currency}`}
            </span>
          </div>

          <div className="space-y-4">
            {SINGLE_PIECES.map((piece) => {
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
                  className="group relative flex flex-col justify-between gap-6 rounded-[24px] border border-johelo-paper/12 bg-johelo-ink-soft/90 px-6 py-6 transition-colors duration-200 hover:border-johelo-orange/55 sm:px-8 sm:py-7 lg:flex-row lg:items-center"
                >
                  {/* Left: vibrant title + 1-line description + checkmarked deliverables strip */}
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

                  {/* Right: Large tabular starting price + crisp high-contrast pill CTA */}
                  <div className="flex shrink-0 flex-col items-start justify-between gap-4 border-t border-johelo-paper/10 pt-5 sm:flex-row sm:items-center lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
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
          {/* Secondary Lead Path: Cotización Rápida (without picking a calendar hour) */}
          <section
            id="cotizar"
            className="mt-16 rounded-[28px] border border-johelo-paper/14 bg-johelo-ink-soft p-6 sm:p-10"
          >
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
              <div className="min-w-0">
                <span className="font-mono-tech text-[11px] font-bold tracking-[0.12em] text-johelo-orange uppercase">
                  {isEs ? "COTIZACIÓN RÁPIDA // SIN AGENDAR HORA" : "QUICK QUOTE // NO CALL NEEDED"}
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
                  className="h-11 rounded-xl border border-johelo-paper/14 bg-johelo-ink px-3.5 text-sm text-johelo-paper placeholder:text-johelo-paper/40"
                />
                <input
                  required
                  value={qContact}
                  onChange={(e) => setQContact(e.target.value)}
                  placeholder={isEs ? "Tu WhatsApp o correo *" : "WhatsApp or email *"}
                  className="h-11 rounded-xl border border-johelo-paper/14 bg-johelo-ink px-3.5 text-sm text-johelo-paper placeholder:text-johelo-paper/40"
                />
                <select
                  aria-label={isEs ? "Tipo de proyecto" : "Project type"}
                  value={qService}
                  onChange={(e) => setQService(e.target.value)}
                  className="h-11 rounded-xl border border-johelo-paper/14 bg-johelo-ink px-3.5 text-sm text-johelo-paper"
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
                  className="h-11 rounded-xl border border-johelo-paper/14 bg-johelo-ink px-3.5 text-sm text-johelo-paper placeholder:text-johelo-paper/40"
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
                  className="rounded-xl border border-johelo-paper/14 bg-johelo-ink p-3.5 text-sm text-johelo-paper placeholder:text-johelo-paper/40 sm:col-span-2"
                />
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-snug text-johelo-paper/68 sm:col-span-2">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#ff6a00]"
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

      <footer className="border-t border-johelo-paper/12 bg-johelo-footer px-4 py-8 text-johelo-paper/68 sm:px-6 md:px-10">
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
    </div>
  );
}

export default PlansPageExperience;
