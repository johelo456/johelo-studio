import { useEffect, useState } from "react";

export type DeviceTier = "lite" | "full";

export interface DeviceProfile {
  /** Only "lite" on genuinely low-memory/slow-network/reduced-motion hardware — NOT every phone! */
  tier: DeviceTier;
  isCompact: boolean;
  reducedMotion: boolean;
  ready: boolean;
}

interface NavigatorConnection {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Smart hardware-based tiering:
 * - Modern phones keep full CSS 3D Coverflow, Kinetic Hero, FLIP Calendar, and
 *   animated pricing at 60fps.
 * - WebGL-heavy effects (Elastic ScatterList & liquid WebGL marquee) automatically
 *   skip only on low-RAM/2G/saveData/reduced-motion hardware or narrow viewports
 *   where touch layouts feel sharper.
 */
export function useDeviceTier(desktopBreakpoint = 900): DeviceProfile {
  const [profile, setProfile] = useState<DeviceProfile>({
    tier: "lite",
    isCompact: false,
    reducedMotion: false,
    ready: false,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const evaluate = () => {
      const width = window.innerWidth;
      const isCompact = width < desktopBreakpoint;
      const reducedMotion = mqMotion.matches;

      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: NavigatorConnection;
      };
      const mem = nav.deviceMemory ?? 8;
      const cores = nav.hardwareConcurrency ?? 8;
      const conn = nav.connection;
      const saveData = Boolean(conn?.saveData);
      const slowNet = conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g";

      const isLowPower = mem <= 2 || cores <= 2 || saveData || slowNet || reducedMotion;
      const tier: DeviceTier = !isLowPower ? "full" : "lite";

      setProfile({ tier, isCompact, reducedMotion, ready: true });
    };

    evaluate();
    window.addEventListener("resize", evaluate, { passive: true });
    mqMotion.addEventListener("change", evaluate);
    return () => {
      window.removeEventListener("resize", evaluate);
      mqMotion.removeEventListener("change", evaluate);
    };
  }, [desktopBreakpoint]);

  return profile;
}
