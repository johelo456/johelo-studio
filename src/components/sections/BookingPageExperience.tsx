"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarCheck, Lock, MessageSquareText } from "lucide-react";
import { SiteHeader } from "@/components/ui/johelo-kinetic-hero";
import { MobileBottomDock } from "@/components/ui/mobile-bottom-dock";
import { AmbientBookingShader } from "@/components/ui/ambient-booking-shader";
import { JoheloBookingCalendar } from "@/components/ui/cue-cell-to-card-calendar-expansion";
import { JoheloLogo } from "@/components/ui/johelo-logo";
import { TransformBox } from "@/components/ui/brutalist-motifs";
import type { Lang, PortfolioPayload } from "@/lib/types";

export function BookingPageExperience({
  initialData,
  initialLang = "es",
  preselectedService = "",
  preselectedPlan = "",
}: {
  initialData: PortfolioPayload;
  initialLang?: Lang;
  preselectedService?: string;
  preselectedPlan?: string;
}) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [shaderPulse, setShaderPulse] = useState(0);
  const isEs = lang === "es";
  const { settings, services, availability } = initialData;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("johelo_lang");
      if (saved === "es" || saved === "en") setLang(saved);
    } catch {
      // ignore
    }
  }, []);

  const handleToggleLang = (next: Lang) => {
    setLang(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem("johelo_lang", next);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-johelo-ink text-johelo-paper">
      {/* Live interactive WebGL GLSL obsidian liquid-silk shader canvas */}
      <AmbientBookingShader pulseSignal={shaderPulse} />

      <div className="relative z-10 flex flex-1 flex-col">
        <SiteHeader
          lang={lang}
          onToggleLang={handleToggleLang}
          brand={settings.brand_name}
          activePath="/agendar"
          theme="dark"
        />

        <main className="mx-auto flex w-full max-w-[1380px] flex-1 items-center px-4 py-6 sm:px-6 sm:py-10 md:px-10 md:py-16">
          <div className="grid w-full grid-cols-1 items-center gap-7 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            {/* Mobile-first compact headline directly above calendar */}
            <div className="min-w-0 lg:hidden">
              {preselectedPlan && (
                <p className="mt-0 mb-2 text-[12.5px] font-semibold text-johelo-orange">
                  {isEs ? `Selección: ${preselectedPlan}` : `Selected: ${preselectedPlan}`}
                </p>
              )}
              <h1
                className="font-display m-0 min-w-0 text-[clamp(1.28rem,5.4vw,1.95rem)] leading-[1.08] font-black tracking-[-0.03em] text-johelo-paper uppercase"
                style={{ overflowWrap: "break-word" }}
              >
                <span className="block">{isEs ? "ELIGE TU DÍA." : "PICK YOUR DAY."}</span>
                <span className="mt-2 block">
                  <TransformBox className="text-johelo-orange">
                    {isEs ? "REUNÁMONOS." : "LET'S MEET."}
                  </TransformBox>
                </span>
              </h1>
              <p className="mt-3 mb-0 text-[13.5px] leading-relaxed text-johelo-paper/68">
                {isEs
                  ? "Toca una fecha verde o amarilla abajo para apartar tu horario y abrir tu chat privado."
                  : "Tap any green or amber date below to reserve your slot and open your private room."}
              </p>
            </div>

            <div className="order-3 min-w-0 lg:order-1">
              <div className="hidden lg:block">
                {preselectedPlan && (
                  <p className="mt-0 mb-3 text-[13px] font-semibold text-johelo-orange">
                    {isEs ? `Selección: ${preselectedPlan}` : `Selected: ${preselectedPlan}`}
                  </p>
                )}

                <h1
                  className="font-display m-0 min-w-0 text-[clamp(2rem,5vw,3.75rem)] leading-[1.03] font-black tracking-[-0.03em] text-johelo-paper uppercase"
                  style={{ overflowWrap: "break-word" }}
                >
                  <span className="block">{isEs ? "ELIGE TU DÍA." : "PICK YOUR DAY."}</span>
                  <span className="mt-3 block">
                    <TransformBox className="text-johelo-orange">
                      {isEs ? "REUNÁMONOS." : "LET'S MEET."}
                    </TransformBox>
                  </span>
                </h1>

                <p className="mt-5 max-w-[46ch] text-[16px] leading-[1.6] text-johelo-paper/72">
                  {isEs
                    ? "Escoge una fecha disponible en el calendario para conversar sobre tu proyecto, aterrizar presupuesto y abrir tu sala privada."
                    : "Pick an open date on the calendar to review your project, frame a realistic budget, and open your private room."}
                </p>
              </div>

              {/* Editorial hairline process list — below calendar on mobile, left column on desktop */}
              <ol className="m-0 divide-y divide-johelo-paper/12 border-y border-johelo-paper/12 list-none p-0 text-[13.5px] sm:text-[14px] lg:mt-9">
                <li className="flex items-start gap-3.5 py-3.5 sm:py-4">
                  <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-johelo-green" aria-hidden="true" />
                  <span className="text-johelo-paper/82">
                    {isEs
                      ? "Apartas día y horario, y eliges si prefieres videollamada o vernos en persona."
                      : "Pick your date and slot, choosing video call or an in-person meeting."}
                  </span>
                </li>
                <li className="flex items-start gap-3.5 py-3.5 sm:py-4">
                  <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-johelo-orange" aria-hidden="true" />
                  <span className="text-johelo-paper/82">
                    {isEs
                      ? "Al confirmar se abre tu chat privado: pega enlaces o videos de referencia que cargan ahí mismo."
                      : "Your private chat opens immediately: share reference links or videos that preview inline."}
                  </span>
                </li>
                <li className="flex items-start gap-3.5 py-3.5 sm:py-4">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-johelo-gold" aria-hidden="true" />
                  <span className="text-johelo-paper/82">
                    {isEs
                      ? "Cuando confirmemos el adelanto del proyecto, se desbloquea mi WhatsApp directo en tu sala."
                      : "Once your deposit is confirmed, direct WhatsApp unlocks inside your room."}
                  </span>
                </li>
              </ol>
            </div>

            <div className="order-2 min-w-0 lg:order-2">
              <JoheloBookingCalendar
                lang={lang}
                settings={settings}
                availability={availability}
                services={services}
                preselectedService={preselectedService}
                preselectedPlan={preselectedPlan}
                onInteract={() => setShaderPulse((p) => p + 1)}
              />
            </div>
          </div>
        </main>

        <footer className="border-t border-johelo-paper/12 bg-johelo-footer/80 px-4 pt-7 pb-24 text-johelo-paper/68 sm:px-6 md:px-10 md:pb-7">
          <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4">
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
                href="/planes"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-johelo-paper/80 no-underline hover:text-johelo-orange"
              >
                <span>{isEs ? "Ver planes aproximados" : "View plan estimates"}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </footer>
      </div>

      <MobileBottomDock lang={lang} activePath="/agendar" />
    </div>
  );
}

export default BookingPageExperience;
