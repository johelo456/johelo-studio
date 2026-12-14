"use client";

import { useEffect, useRef } from "react";

export interface AmbientBookingShaderProps {
  /** Incremented whenever the user interacts with a date/month to emit a subtle harmonic pulse. */
  pulseSignal?: number;
  className?: string;
}

const VERT_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Domain-warped FBM liquid obsidian silk with interactive pointer light & subtle volcanic vermilion rim.
// Pure single-pass GLSL ES 1.00 fragment shader: compiles reliably on WebGL1 & WebGL2, mobile & desktop.
const FRAG_SRC = `
precision highp float;

uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_pulse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / max(u_res, vec2(1.0));
  vec2 p = uv * 2.0 - 1.0;
  float aspect = u_res.x / max(u_res.y, 1.0);
  p.x *= aspect;

  vec2 m = (u_mouse * 2.0 - 1.0);
  m.x *= aspect;

  float t = u_time * 0.14;

  // Two-stage domain warping for fluid obsidian silk flow
  vec2 q = vec2(
    fbm(p * 1.15 + vec2(0.0, t)),
    fbm(p * 1.15 + vec2(5.2, -t * 0.85))
  );
  vec2 r = vec2(
    fbm(p * 1.45 + 2.4 * q + vec2(1.7, 9.2) + t * 0.6),
    fbm(p * 1.45 + 2.4 * q + vec2(8.3, 2.8) - t * 0.5)
  );
  float f = fbm(p * 1.2 + 2.1 * r);

  // Subtle concentric harmonic ripple triggered when picking a date
  float distM = length(p - m);
  float mouseGlow = exp(-distM * distM * 1.35);
  float ripple = exp(-abs(distM - (1.0 - u_pulse) * 1.4) * 7.5) * u_pulse * 0.35;

  // Warm carbon studio base (#0E0C0A) + smoked espresso silk (#1A1613) + pure Johelo orange (#FF6A00) & warm gold (#FFCE3B)
  vec3 obsidian = vec3(0.055, 0.047, 0.039);
  vec3 graphite = vec3(0.102, 0.086, 0.075);
  vec3 vermilion = vec3(1.000, 0.416, 0.000);
  vec3 amber = vec3(1.000, 0.808, 0.231);

  vec3 col = mix(obsidian, graphite, smoothstep(0.18, 0.82, f));

  // Luminous diagonal silk filament along right/top where the calendar sits
  float ridge = smoothstep(0.42, 0.88, length(r)) * smoothstep(-0.6, 1.1, p.x * 0.55 - p.y * 0.35);
  col += vermilion * ridge * 0.21;
  col += amber * pow(clamp(f * length(q), 0.0, 1.0), 3.0) * 0.09;

  // Interactive pointer spotlight + click harmonic wave
  col += mix(vermilion, amber, 0.35) * (mouseGlow * 0.14 + ripple);

  // Soft filmic vignette so edges settle cleanly into #0e0c0a
  float vig = smoothstep(1.65, 0.35, length(uv * 2.0 - 1.0));
  col = mix(obsidian, col, 0.32 + 0.68 * vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/**
 * Interactive WebGL GLSL atmospheric shader canvas for `/agendar` ("Reunirnos"):
 * - Renders a dark domain-warped liquid-obsidian field with Johelo vermilion/amber filaments.
 * - Responds smoothly to pointer position and date selection pulses.
 * - Automatically pauses offscreen, honors `prefers-reduced-motion`, and disposes cleanly.
 */
export function AmbientBookingShader({ pulseSignal = 0, className = "" }: AmbientBookingShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulseRef = useRef(0);

  useEffect(() => {
    if (pulseSignal > 0) {
      pulseRef.current = 1.0;
    }
  }, [pulseSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = vs && fs ? gl.createProgram() : null;
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, "u_time");
    const uRes = gl.getUniformLocation(prog, "u_res");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uPulse = gl.getUniformLocation(prog, "u_pulse");

    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mqReduced.matches;
    const onReducedChange = () => {
      reduced = mqReduced.matches;
    };
    mqReduced.addEventListener("change", onReducedChange);

    const mouseTarget = { x: 0.68, y: 0.45 };
    const mouseSmooth = { x: 0.68, y: 0.45 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      mouseTarget.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      mouseTarget.y = Math.min(1, Math.max(0, 1 - (e.clientY - rect.top) / rect.height));
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let w = 1;
    let h = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const cap = rect.width < 768 ? 1.0 : 1.35;
      const dpr = Math.min(window.devicePixelRatio || 1, cap);
      w = Math.max(1, Math.round(rect.width * dpr));
      h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    let raf = 0;
    let alive = true;
    const t0 = performance.now();
    let prev = t0;

    const renderFrame = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;

      if (visible) {
        mouseSmooth.x += (mouseTarget.x - mouseSmooth.x) * Math.min(1, dt * 4.5);
        mouseSmooth.y += (mouseTarget.y - mouseSmooth.y) * Math.min(1, dt * 4.5);
        pulseRef.current = Math.max(0, pulseRef.current - dt * 1.45);

        gl.viewport(0, 0, w, h);
        gl.useProgram(prog);
        gl.uniform1f(uTime, reduced ? 2.4 : (now - t0) / 1000);
        gl.uniform2f(uRes, w, h);
        gl.uniform2f(uMouse, mouseSmooth.x, mouseSmooth.y);
        gl.uniform1f(uPulse, reduced ? 0 : pulseRef.current);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      if (!reduced) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    raf = requestAnimationFrame(renderFrame);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      mqReduced.removeEventListener("change", onReducedChange);
      if (!gl.isContextLost()) {
        gl.useProgram(null);
        gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}

export default AmbientBookingShader;
