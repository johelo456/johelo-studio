"use client";

import { useEffect, useRef, useState } from "react";
import NumberFlow from "@number-flow/react";
import confetti from "canvas-confetti";
import { ArrowUpRight, Check, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Lang, PlanBillingKind, PlanItem } from "@/lib/types";

export interface PricingSectionProps {
  plans: PlanItem[];
  lang: Lang;
  currency?: "COP" | "USD";
  onCurrencyChange?: (next: "COP" | "USD") => void;
  title?: string;
  description?: string;
  note?: string;
}

/**
 * Adapted Johelo PricingSection:
 * - Zero payment gateway (every CTA opens `/agendar?plan=...` with pre-filled scope).
 * - Smooth rolling NumberFlow price transitions between Pago Único ↔ Mensual and COP ↔ USD.
 * - Supports controlled `currency` so single-piece services below stay 100% synced.
 */
export function PricingSection({
  plans,
  lang,
  currency: controlledCurrency,
  onCurrencyChange,
  title,
  description,
  note,
}: PricingSectionProps) {
  const [mounted, setMounted] = useState(false);
  const [billing, setBilling] = useState<PlanBillingKind>("one_time");
  const [localCurrency, setLocalCurrency] = useState<"COP" | "USD">(lang === "en" ? "USD" : "COP");
  const oneTimeRef = useRef<HTMLButtonElement>(null);
  const monthlyRef = useRef<HTMLButtonElement>(null);
  const [pillStyle, setPillStyle] = useState<{ width: number; x: number }>({ width: 0, x: 0 });

  const currency = controlledCurrency ?? localCurrency;
  const setCurrency = (next: "COP" | "USD") => {
    setLocalCurrency(next);
    onCurrencyChange?.(next);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!controlledCurrency) {
      setLocalCurrency(lang === "en" ? "USD" : "COP");
    }
  }, [lang, controlledCurrency]);

  useEffect(() => {
    const activeBtn = billing === "one_time" ? oneTimeRef.current : monthlyRef.current;
    if (activeBtn) {
      setPillStyle({ width: activeBtn.offsetWidth, x: activeBtn.offsetLeft });
    }
  }, [billing, lang]);

  const handleBillingChange = (next: PlanBillingKind) => {
    if (next === billing) return;
    setBilling(next);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (next === "monthly" && !reduced && monthlyRef.current) {
      const rect = monthlyRef.current.getBoundingClientRect();
      confetti({
        particleCount: 42,
        spread: 65,
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
        colors: ["#ff6a00", "#ffce3b", "#f5efe4"],
        ticks: 180,
        gravity: 1.25,
        startVelocity: 24,
      });
    }
  };

  const visiblePlans = plans.filter((p) => p.billing_kind === billing && p.published !== 0);

  return (
    <section className="relative overflow-hidden bg-johelo-ink px-4 pt-7 pb-8 text-johelo-paper sm:px-6 sm:pt-12 sm:pb-10 md:px-10 md:pt-16 md:pb-12">
      <div aria-hidden="true" className="hero-atmosphere pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto max-w-[1200px]">
        <div className="mx-auto max-w-2xl text-center">
          <h1
            className="m-0 min-w-0 text-[clamp(1.85rem,6.4vw,4rem)] leading-[1.03] font-semibold tracking-[-0.035em] text-balance"
            style={{ overflowWrap: "break-word" }}
          >
            {title ||
              (lang === "es"
                ? "Inversión clara, sin letra pequeña."
                : "Clear estimates, zero agency fluff.")}
          </h1>
          <p className="mx-auto mt-3 max-w-[52ch] text-[14.5px] leading-relaxed text-johelo-paper/70 sm:mt-4 sm:text-[16px]">
            {description ||
              (lang === "es"
                ? "Referencias reales para ubicar tu presupuesto. Cada proyecto se ajusta contigo antes de arrancar."
                : "Honest starting ranges to frame your budget. Final scope is tailored 1-on-1 before we start.")}
          </p>
        </div>

        {/* Controls: One-time vs Monthly + COP vs USD */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:mt-8 sm:gap-3">
          <div className="relative inline-flex items-center rounded-full border border-johelo-paper/14 bg-johelo-ink-soft p-1">
            <div
              aria-hidden="true"
              className="absolute top-1 bottom-1 left-0 rounded-full bg-johelo-orange transition-transform duration-300 ease-out"
              style={{
                width: pillStyle.width || "50%",
                transform: `translate3d(${pillStyle.x}px, 0, 0)`,
              }}
            />
            <button
              ref={oneTimeRef}
              type="button"
              onClick={() => handleBillingChange("one_time")}
              className={cn(
                "relative z-10 min-h-[38px] cursor-pointer rounded-full px-3 text-[11.5px] font-bold whitespace-nowrap transition-colors sm:px-5 sm:text-sm",
                billing === "one_time"
                  ? "text-johelo-ink"
                  : "text-johelo-paper/65 hover:text-johelo-paper"
              )}
            >
              <span className="sm:hidden">{lang === "es" ? "Pago único" : "One-time"}</span>
              <span className="hidden sm:inline">
                {lang === "es" ? "Pago único (Web y Marca)" : "One-time (Web & Brand)"}
              </span>
            </button>
            <button
              ref={monthlyRef}
              type="button"
              onClick={() => handleBillingChange("monthly")}
              className={cn(
                "relative z-10 min-h-[38px] cursor-pointer rounded-full px-3 text-[11.5px] font-bold whitespace-nowrap transition-colors sm:px-5 sm:text-sm",
                billing === "monthly"
                  ? "text-johelo-ink"
                  : "text-johelo-paper/65 hover:text-johelo-paper"
              )}
            >
              <span className="sm:hidden">{lang === "es" ? "Mensual" : "Monthly"}</span>
              <span className="hidden sm:inline">
                {lang === "es" ? "Mensual (Videos)" : "Monthly (Videos)"}
              </span>
            </button>
          </div>

          <div
            className="inline-flex rounded-full border border-johelo-paper/14 bg-johelo-ink-soft p-1 text-xs font-semibold"
            role="group"
            aria-label={lang === "es" ? "Moneda" : "Currency"}
          >
            {(["COP", "USD"] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                aria-pressed={currency === cur}
                className={cn(
                  "min-h-[34px] cursor-pointer rounded-full px-3.5 transition-colors",
                  currency === cur
                    ? "bg-johelo-paper text-johelo-ink"
                    : "text-johelo-paper/62 hover:text-johelo-paper"
                )}
              >
                {cur}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile swipe cue */}
        <p className="font-mono-tech mt-6 mb-0 text-center text-[11px] font-semibold text-johelo-paper/50 lg:hidden">
          {lang === "es"
            ? "← Desliza para comparar los 3 paquetes →"
            : "← Swipe to compare all 3 packages →"}
        </p>

        {/* Plan cards: horizontal swipe deck on mobile (< lg), 3-column grid on desktop */}
        <div className="no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-4 pb-2 lg:mx-0 lg:mt-10 lg:grid lg:grid-cols-3 lg:items-stretch lg:gap-5 lg:overflow-visible lg:px-0 lg:pt-0 lg:pb-0">
          {visiblePlans.map((plan) => {
            const name = lang === "es" ? plan.name_es : plan.name_en;
            const desc = lang === "es" ? plan.desc_es : plan.desc_en;
            const period = lang === "es" ? plan.period_es : plan.period_en;
            const features = lang === "es" ? plan.features_es : plan.features_en;
            const amount = currency === "COP" ? plan.price_cop : plan.price_usd;
            const isPopular = Boolean(plan.is_popular);
            const bookHref = `/agendar?plan=${encodeURIComponent(name)}&service=${encodeURIComponent(name)}`;

            return (
              <article
                key={plan.id}
                className={cn(
                  "relative flex w-[84vw] max-w-[360px] shrink-0 snap-center flex-col rounded-[24px] p-5 transition-transform duration-300 sm:p-7 lg:w-auto lg:max-w-none lg:shrink lg:rounded-[26px]",
                  isPopular
                    ? "border-2 border-johelo-orange bg-johelo-ink-soft lg:-translate-y-2"
                    : "border border-johelo-paper/12 bg-johelo-ink-soft/80"
                )}
              >
                {isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-johelo-orange px-3.5 py-1 text-xs font-bold text-johelo-ink">
                      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      {lang === "es" ? "Más elegido" : "Most popular"}
                    </span>
                  </div>
                )}

                <div>
                  <h2 className="m-0 text-xl font-bold tracking-[-0.02em] text-johelo-paper">{name}</h2>
                  <p className="mt-2 mb-0 text-sm leading-relaxed text-johelo-paper/68">{desc}</p>

                  <div className="mt-6 border-y border-johelo-paper/10 py-5">
                    <span className="block text-xs font-semibold text-johelo-gold">
                      {lang === "es" ? "Desde" : "Starting at"}
                    </span>
                    <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                      <span className="text-3xl font-extrabold tracking-tight text-johelo-paper sm:text-4xl">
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
                      <span className="text-xs font-semibold text-johelo-paper/55">{currency}</span>
                    </div>
                    <span className="mt-1 block text-xs text-johelo-paper/55">{period}</span>
                  </div>

                  <ul className="m-0 mt-5 space-y-2.5 list-none p-0 text-sm text-johelo-paper/82">
                    {features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-johelo-green" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-auto pt-7">
                  <a
                    href={bookHref}
                    className={cn(
                      "inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold no-underline transition-opacity hover:opacity-95",
                      isPopular
                        ? "bg-johelo-orange text-johelo-ink"
                        : "bg-johelo-paper text-johelo-ink"
                    )}
                  >
                    <span>{lang === "es" ? "Cotizar y reunirnos" : "Quote & meet"}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-[13px] text-johelo-paper/55">
          {note ||
            (lang === "es"
              ? "Sin pasarela de pago obligatoria. Cotizamos el alcance exacto cuando nos reunimos o en tu chat privado."
              : "No forced checkout. We finalize exact scope together when we meet or inside your private chat.")}
        </p>
      </div>
    </section>
  );
}

export default PricingSection;
