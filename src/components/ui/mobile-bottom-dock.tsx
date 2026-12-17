"use client";

import { Calendar, Home, Layers, LayoutGrid } from "lucide-react";
import { GradualBlur } from "./gradual-blur";
import type { Lang } from "@/lib/types";

export interface MobileBottomDockProps {
  lang: Lang;
  activePath: "/" | "/planes" | "/agendar" | "/servicios";
  onGalleryTap?: () => void;
}

/**
 * Native iOS-Inspired Frosted Glass Bottom Dock + React Bits <GradualBlur /> Edge Feather (Mobile ONLY: md:hidden).
 * - Progressive multi-layer blur softly feathers scrolling content right behind the thumb capsule (autoHides at footer).
 * - Crisp iOS 16 translucent glass rim (`backdrop-blur-2xl`, inner top specular highlight) fused with Johelo orange accent.
 */
export function MobileBottomDock({
  lang,
  activePath,
  onGalleryTap,
}: MobileBottomDockProps) {
  const isEs = lang === "es";

  const items = [
    {
      id: "home" as const,
      href: "/",
      label: isEs ? "Inicio" : "Home",
      icon: Home,
      active: activePath === "/",
    },
    {
      id: "gallery" as const,
      href: "/#galeria-movil",
      label: isEs ? "Galería" : "Gallery",
      icon: LayoutGrid,
      active: activePath === "/servicios",
    },
    {
      id: "plans" as const,
      href: "/planes",
      label: isEs ? "Planes" : "Plans",
      icon: Layers,
      active: activePath === "/planes",
    },
    {
      id: "book" as const,
      href: "/agendar",
      label: isEs ? "Cita" : "Meet",
      icon: Calendar,
      active: activePath === "/agendar",
    },
  ];

  return (
    <>
      {/* Progressive iOS-style bottom blur ramp behind the floating dock */}
      <GradualBlur
        position="bottom"
        target="page"
        height="6.4rem"
        strength={2}
        layers={8}
        curve="bezier"
        exponential
        saturation={1.25}
        tint="rgba(14, 12, 10, 0.72)"
        autoHide
        zIndex={45}
        className="md:hidden"
      />

      <nav
        aria-label={isEs ? "Navegación móvil principal" : "Primary mobile navigation"}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 md:hidden"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      >
        <div className="pointer-events-auto grid w-full max-w-[392px] grid-cols-4 items-center gap-1 rounded-[28px] border border-white/15 bg-johelo-ink/78 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_48px_-10px_rgba(0,0,0,0.9)] backdrop-blur-2xl backdrop-saturate-150">
          {items.map((item) => {
            const Icon = item.icon;
            const isGalleryHere =
              item.id === "gallery" && activePath === "/" && Boolean(onGalleryTap);

            const baseClass = `flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[22px] px-2 py-1.5 text-[10.5px] font-bold tracking-[-0.01em] no-underline transition-colors focus-visible:outline-2 focus-visible:outline-johelo-orange ${
              item.active
                ? "bg-johelo-orange text-johelo-ink shadow-[0_4px_16px_rgba(255,106,0,0.45)]"
                : "text-johelo-paper/78 active:bg-white/10 active:text-johelo-paper"
            }`;

            if (isGalleryHere) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={onGalleryTap}
                  className={`${baseClass} cursor-pointer border-0 bg-transparent`}
                >
                  <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            }

            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={baseClass}
              >
                <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export default MobileBottomDock;
