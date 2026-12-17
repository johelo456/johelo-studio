"use client";

import { Calendar, Home, Layers, LayoutGrid } from "lucide-react";
import type { Lang } from "@/lib/types";

export interface MobileBottomDockProps {
  lang: Lang;
  activePath: "/" | "/planes" | "/agendar" | "/servicios";
  onGalleryTap?: () => void;
}

/**
 * Native App Thumb-Zone Bottom Dock (Mobile ONLY: md:hidden).
 * Keeps all 4 primary studio destinations within effortless thumb reach (>=44px tap targets)
 * while freeing the top of the mobile screen for immediate Hero impact.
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
    <nav
      aria-label={isEs ? "Navegación móvil principal" : "Primary mobile navigation"}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 md:hidden"
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
    >
      <div className="pointer-events-auto grid w-full max-w-[396px] grid-cols-4 items-center gap-1 rounded-full border border-johelo-paper/16 bg-johelo-ink/92 p-1.5 shadow-[0_18px_48px_-10px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        {items.map((item) => {
          const Icon = item.icon;
          const isGalleryHere = item.id === "gallery" && activePath === "/" && Boolean(onGalleryTap);

          const baseClass = `flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[10.5px] font-bold tracking-[-0.01em] no-underline transition-colors focus-visible:outline-2 focus-visible:outline-johelo-orange ${
            item.active
              ? "bg-johelo-orange text-johelo-ink shadow-sm"
              : "text-johelo-paper/72 active:bg-johelo-paper/10 active:text-johelo-paper"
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
  );
}

export default MobileBottomDock;
