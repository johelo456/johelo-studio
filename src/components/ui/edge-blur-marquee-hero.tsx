"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";

export interface EdgeBlurMarqueeImage {
  src: string;
  alt?: string;
}

export interface EdgeBlurMarqueeHeroProps {
  images?: EdgeBlurMarqueeImage[];
  rowImages?: EdgeBlurMarqueeImage[][];
  rows?: number;
  directions?: Array<"ltr" | "rtl">;
  repeatRows?: boolean;
  speed?: number;
  draggable?: boolean;
  dragMode?: "row" | "all";
  hoverPause?: boolean;
  /** Forces the ultra-light CSS flat marquee (zero WebGL shader/atlas allocation) on older/mobile devices. */
  forceFlat?: boolean;

  cardWidth?: number;
  cardHeight?: number;
  phoneCardWidth?: number;
  phoneCardHeight?: number;
  cardGap?: number;
  rowGap?: number;
  radius?: number;

  sharp?: number;
  curve?: number;
  depth?: number;
  blur?: number;
  stretch?: number;
  smear?: number;
  rainbow?: number;
  wobble?: number;
  sideFade?: number;
  edgeFade?: number;

  backdrop?: boolean;
  backdropShape?: "rect" | "oval";
  backdropWidth?: number;
  backdropHeight?: number;
  backdropSoftness?: number;
  backdropOpacity?: number;
  backdropBlur?: number;

  headline?: string;
  headlineAs?: "h1" | "h2" | "p";
  subheadline?: string;
  buttonText?: string;
  buttonHref?: string;
  buttonNewTab?: boolean;
  contentWidth?: number;
  phoneTextScale?: number;
  children?: React.ReactNode;

  background?: string;
  backdropColor?: string;
  headlineColor?: string;
  subheadlineColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;

  className?: string;
  style?: React.CSSProperties;
}

function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function rotate<T>(list: T[], by: number) {
  if (!list.length) return list;
  const k = mod(by, list.length);
  return list.slice(k).concat(list.slice(0, k));
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

function useInView(ref: React.RefObject<HTMLElement | null>, rootMargin = "0px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.02,
      rootMargin,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}

const VERT = "attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }";

const FRAG = `
precision highp float;
uniform vec2 uRes; uniform vec2 uCard; uniform vec2 uGrid;
uniform vec4 uPos; uniform vec4 uCnt; uniform vec4 uOff;
uniform float uRows; uniform float uPitch; uniform float uStep; uniform float uRadius;
uniform float uBlur; uniform float uStretch; uniform float uSmear; uniform float uRainbow;
uniform float uFade; uniform float uFadeY; uniform float uTime; uniform float uWobble;
uniform float uEdge; uniform float uStart; uniform float uDepth; uniform float uCurve; uniform float uRepeat;
uniform sampler2D uTex;
float pick(vec4 v, float r) { return r < 0.5 ? v.x : (r < 1.5 ? v.y : (r < 2.5 ? v.z : v.w)); }
float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 card(vec2 q) {
  vec2 c = uRes * 0.5;
  float dy = q.y - c.y;
  float rr = floor(dy / uPitch + uRows * 0.5);
  if (uRepeat < 0.5 && (rr < 0.0 || rr > uRows - 1.0)) return vec4(0.0);
  float rc = (rr - (uRows - 1.0) * 0.5) * uPitch;
  float r = rr - uRows * floor((rr + 0.5) / uRows);
  float f = (q.x - c.x) / uStep + pick(uPos, r);
  float s = floor(f + 0.5);
  vec2 l = vec2((f - s) * uStep, dy - rc);
  float a = clamp(0.5 - box(l, uCard * 0.5, uRadius), 0.0, 1.0);
  if (a <= 0.0) return vec4(0.0);
  float cnt = max(pick(uCnt, r), 1.0);
  float idx = floor(mod(s + 0.5, cnt)) + pick(uOff, r);
  float col = floor(mod(idx + 0.5, uGrid.x));
  float row = floor((idx + 0.5) / uGrid.x);
  vec2 uv = clamp(l / uCard + 0.5, 0.002, 0.998);
  vec3 rgb = texture2D(uTex, (vec2(col, row) + uv) / uGrid).rgb;
  return vec4(rgb * a, a);
}
vec2 warp(vec2 d, float k, float e) {
  float e2 = e * e;
  float ny = min(abs(d.y) / max(1.0, uRes.y * 0.5), 1.2);
  float z = 1.0 + uDepth * e2 * k;
  float sy = d.y / (z * (1.0 + uStretch * e2 * k * (0.55 + 0.45 * ny)));
  float sx = d.x * (1.0 - uSmear * e2 * k * 0.35) / z;
  sx += uWobble * e * uCard.x * 0.05 * sin(d.y * 6.0 / uCard.y + uTime * 1.3);
  sy += uWobble * e * uCard.y * 0.03 * sin(d.x * 4.0 / uCard.x - uTime * 1.1);
  return uRes * 0.5 + vec2(sx, sy);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 d0 = p - uRes * 0.5;
  float xn = d0.x / uEdge;
  vec2 d = vec2(d0.x, d0.y / (1.0 + uCurve * xn * xn));
  float e = smoothstep(uStart, 1.1, abs(d.x) / uEdge);
  vec4 col;
  if (e < 0.003) {
    col = card(uRes * 0.5 + d);
  } else {
    vec3 acc = vec3(0.0); vec3 ws = vec3(0.0); float aSum = 0.0;
    float dir = d.x < 0.0 ? -1.0 : 1.0;
    for (int i = 0; i < 10; i++) {
      float t = float(i) / 9.0;
      float k = 1.0 + (t - 0.5) * uRainbow * 0.9;
      vec2 j = vec2((t - 0.5) * uBlur * e * 2.0 * dir, (fract(t * 7.13) - 0.5) * uBlur * e * 0.7);
      vec4 sm = card(warp(d + j, k, e));
      vec3 w = vec3(1.0 - smoothstep(0.0, 0.55, t), 1.0 - abs(t - 0.5) * 1.8, smoothstep(0.45, 1.0, t));
      w = mix(vec3(1.0), max(w, 0.0), clamp(uRainbow, 0.0, 1.0));
      acc += sm.rgb * w; ws += w; aSum += sm.a;
    }
    col = vec4(acc / max(ws, vec3(0.0001)), aSum / 10.0);
  }
  float fx = p.x / uRes.x;
  float fy = p.y / uRes.y;
  float fd = max(uFade, 0.0001);
  float fe = max(uFadeY, 0.0001);
  col *= smoothstep(0.0, fd, fx) * smoothstep(0.0, fd, 1.0 - fx);
  col *= smoothstep(0.0, fe, fy) * smoothstep(0.0, fe, 1.0 - fy);
  gl_FragColor = col;
}
`;

const UNIFORMS = [
  "uRes", "uCard", "uGrid", "uPos", "uCnt", "uOff", "uRows", "uPitch", "uStep", "uRadius",
  "uBlur", "uStretch", "uSmear", "uRainbow", "uFade", "uFadeY", "uTime", "uWobble", "uEdge",
  "uStart", "uDepth", "uCurve", "uRepeat", "uTex",
] as const;

interface GLState {
  gl: WebGLRenderingContext;
  prog: WebGLProgram;
  vs: WebGLShader;
  fs: WebGLShader;
  buf: WebGLBuffer;
  tex: WebGLTexture;
  u: Record<string, WebGLUniformLocation | null>;
  maxTex: number;
}

interface GLParts {
  prog?: WebGLProgram | null;
  vs?: WebGLShader | null;
  fs?: WebGLShader | null;
  buf?: WebGLBuffer | null;
  tex?: WebGLTexture | null;
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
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

function freeGL(gl: WebGLRenderingContext, parts: GLParts) {
  if (gl.isContextLost()) return;
  gl.useProgram(null);
  if (parts.prog) {
    if (parts.vs) gl.detachShader(parts.prog, parts.vs);
    if (parts.fs) gl.detachShader(parts.prog, parts.fs);
    gl.deleteProgram(parts.prog);
  }
  if (parts.vs) gl.deleteShader(parts.vs);
  if (parts.fs) gl.deleteShader(parts.fs);
  if (parts.buf) gl.deleteBuffer(parts.buf);
  if (parts.tex) gl.deleteTexture(parts.tex);
}

function initGL(canvas: HTMLCanvasElement): GLState | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = vs && fs ? gl.createProgram() : null;
  if (!vs || !fs || !prog) {
    freeGL(gl, { vs, fs, prog });
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    freeGL(gl, { vs, fs, prog });
    return null;
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  const tex = gl.createTexture();
  if (!buf || !tex) {
    freeGL(gl, { vs, fs, prog, buf, tex });
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const u: Record<string, WebGLUniformLocation | null> = {};
  UNIFORMS.forEach((n) => (u[n] = gl.getUniformLocation(prog, n)));
  // Capped at 2048px to protect GPU VRAM on laptops & mid-range hardware
  const maxTex = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048);
  return { gl, prog, vs, fs, buf, tex, u, maxTex };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "sync";
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(() => resolve(img)).catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function buildAtlas(srcs: string[], ratio: number, maxTex: number) {
  const n = Math.max(1, srcs.length);
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  let cw = Math.min(540, Math.floor(maxTex / cols));
  let ch = Math.round(cw / ratio);
  if (ch * rows > maxTex) {
    ch = Math.floor(maxTex / rows);
    cw = Math.round(ch * ratio);
  }
  const canvas = document.createElement("canvas");
  canvas.width = cols * cw;
  canvas.height = rows * ch;
  const ctx = canvas.getContext("2d");
  const imgs = await Promise.all(srcs.map(loadImage));
  if (!ctx) return null;
  imgs.forEach((img, i) => {
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    if (!img || !img.naturalWidth) {
      ctx.fillStyle = "#26262b";
      ctx.fillRect(x, y, cw, ch);
      return;
    }
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, cw, ch);
    ctx.clip();
    ctx.drawImage(img, x + (cw - w) / 2, y + (ch - h) / 2, w, h);
    ctx.restore();
  });
  return { canvas, cols, rows };
}

export function EdgeBlurMarqueeHero({
  images = [],
  rowImages,
  rows = 3,
  directions = ["ltr", "rtl", "ltr"],
  repeatRows = false,
  speed = 34,
  draggable = true,
  dragMode = "row",
  hoverPause = false,
  forceFlat = false,
  cardWidth = 340,
  cardHeight = 230,
  phoneCardWidth = 156,
  phoneCardHeight = 108,
  cardGap = 24,
  rowGap = 24,
  radius = 18,
  sharp = 52,
  curve = 88,
  depth = 65,
  blur = 16,
  stretch = 130,
  smear = 50,
  rainbow = 78,
  wobble = 18,
  sideFade = 4,
  edgeFade = 8,
  backdrop = true,
  backdropShape = "rect",
  backdropWidth = 58,
  backdropHeight = 64,
  backdropSoftness = 22,
  backdropOpacity = 90,
  backdropBlur = 10,
  headline = "Siempre avanzando. Tu marca también.",
  headlineAs = "h2",
  subheadline,
  buttonText,
  buttonHref,
  buttonNewTab = false,
  contentWidth = 640,
  phoneTextScale = 56,
  children,
  background = "#F5EFE4",
  backdropColor,
  headlineColor = "#0E0C0A",
  subheadlineColor = "#4A433C",
  buttonColor = "#FF6A00",
  buttonTextColor = "#0E0C0A",
  className = "",
  style,
}: EdgeBlurMarqueeHeroProps) {
  const reduceMotion = useReducedMotion();
  const hintId = "ebm-hint-" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const rowCount = clamp(Math.round(rows || 3), 1, 3);

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(rootRef, "0px");
  const nearView = useInView(rootRef, "400px");
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (nearView && !activated) setActivated(true);
  }, [nearView, activated]);

  const clean = (list?: EdgeBlurMarqueeImage[]) => (list || []).filter((p) => p && p.src);
  const perRow = (rowImages || []).map(clean);
  const firstList = perRow.find((l) => l.length) || clean(images);
  const rowLists: EdgeBlurMarqueeImage[][] = [];
  for (let r = 0; r < rowCount; r++) {
    if (perRow[r] && perRow[r].length) rowLists.push(perRow[r]);
    else rowLists.push(rotate(firstList, Math.ceil((firstList.length * r) / rowCount)));
  }
  const hasImages = firstList.length > 0;
  const counts = rowLists.map((l) => l.length);
  const offsets: number[] = [];
  let total = 0;
  rowLists.forEach((l) => {
    offsets.push(total);
    total += l.length;
  });
  const allSrcs = rowLists.reduce((acc: string[], l) => acc.concat(l.map((p) => p.src)), []);
  const srcKey = allSrcs.join("|");

  const [size, setSize] = useState({ w: 1200, h: 640 });
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const small = size.w < 810;
  const gapY = small ? Math.round(rowGap * 0.55) : rowGap;
  const gapX = small ? Math.round(cardGap * 0.55) : cardGap;
  const cardW = Math.max(24, small ? phoneCardWidth : cardWidth);
  const cardH = Math.max(24, small ? phoneCardHeight : cardHeight);
  const pitch = cardH + gapY;
  const safeRatio = Math.round(clamp(cardW / cardH, 0.2, 5) * 50) / 50;
  const step = cardW + gapX;
  const edgeSpan = small ? Math.max(size.w * 0.5, 160) : Math.max(size.w / 2, 300);
  const effectiveSharp = small ? Math.min(sharp, 34) : sharp;
  const effectiveCurve = small ? Math.max(curve, 112) : curve;
  const effectiveBlur = small ? Math.max(blur, 14) : blur;
  const effectiveRainbow = small ? Math.max(rainbow, 88) : rainbow;

  const posRef = useRef([0.15, 0.55, 0.35, 0]);
  const velRef = useRef([0, 0, 0, 0]);
  const hoveredRef = useRef(false);
  const dragRef = useRef({
    active: false,
    rows: [] as number[],
    x: 0,
    starts: [] as number[],
    lastX: 0,
    lastT: 0,
    v: 0,
  });
  const [dragging, setDragging] = useState(false);

  const [glOk, setGlOk] = useState<boolean | null>(forceFlat ? false : null);
  const glRef = useRef<GLState | null>(null);
  const atlasRef = useRef<{ cols: number; rows: number } | null>(null);
  const dirty = useRef(true);
  const kickRef = useRef<(() => void) | null>(null);
  const flatRow0 = useRef<HTMLDivElement>(null);
  const flatRow1 = useRef<HTMLDivElement>(null);
  const flatRow2 = useRef<HTMLDivElement>(null);
  const flatRowRefs = [flatRow0, flatRow1, flatRow2];
  const flat = forceFlat || glOk === false;

  // Lazy-init WebGL once when user approaches this section (stays alive until unmount)
  useEffect(() => {
    if (forceFlat) {
      setGlOk(false);
      return;
    }
    if (!activated) return;
    const canvas = canvasRef.current;
    if (!canvas || glRef.current) return;
    const state = initGL(canvas);
    glRef.current = state;
    setGlOk(!!state);
    if (!state) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      glRef.current = null;
      setGlOk(false);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      freeGL(state.gl, state);
      glRef.current = null;
      atlasRef.current = null;
    };
  }, [forceFlat, activated]);

  useEffect(() => {
    const state = glRef.current;
    if (flat || !glOk || !state || !allSrcs.length) return;
    let cancelled = false;
    buildAtlas(allSrcs, safeRatio, state.maxTex).then((atlas) => {
      if (cancelled || !atlas || !glRef.current) return;
      const gl = state.gl;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, state.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
      } catch {
        setGlOk(false);
        return;
      }
      atlasRef.current = { cols: atlas.cols, rows: atlas.rows };
      dirty.current = true;
      if (kickRef.current) kickRef.current();
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flat, glOk, srcKey, safeRatio]);

  const dpr =
    typeof window !== "undefined"
      ? Math.min(window.devicePixelRatio || 1, small ? 1.2 : 1.5)
      : 1;
  const params = {
    w: size.w,
    h: size.h,
    cardW,
    cardH,
    step,
    pitch,
    radius,
    rowCount,
    counts,
    offsets,
    dirs: directions,
    speed: reduceMotion ? 0 : speed,
    hoverPause,
    wobble: reduceMotion ? 0 : wobble,
    edgeSpan,
    repeatRows,
    sharp: effectiveSharp,
    curve: effectiveCurve,
    depth,
    blur: effectiveBlur,
    stretch,
    smear,
    rainbow: effectiveRainbow,
    sideFade,
    edgeFade,
  };
  const paramsRef = useRef(params);
  paramsRef.current = params;
  useEffect(() => {
    dirty.current = true;
    if (kickRef.current) kickRef.current();
  });

  useEffect(() => {
    if (!flat && glOk === null) return;
    let raf = 0;
    let alive = true;
    let last = 0;

    const draw = (time: number) => {
      const pr = paramsRef.current;
      const pos = posRef.current;
      if (flat) {
        for (let r = 0; r < pr.rowCount; r++) {
          const el = flatRowRefs[r].current;
          const n = pr.counts[r] || 1;
          if (!el) continue;
          const c0 = Math.ceil(pr.w / (2 * n * pr.step)) + 1;
          const t = pr.w / 2 - pr.cardW / 2 - (mod(pos[r], n) + c0 * n) * pr.step;
          el.style.transform = `translate3d(${t.toFixed(1)}px,0,0)`;
        }
        return true;
      }
      const state = glRef.current;
      const atlas = atlasRef.current;
      const canvas = canvasRef.current;
      if (!state || !atlas || !canvas) return false;
      const W = Math.max(1, Math.round(pr.w * dpr));
      const H = Math.max(1, Math.round(pr.h * dpr));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      const { gl, u } = state;
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(state.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, state.tex);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform2f(u.uCard, pr.cardW * dpr, pr.cardH * dpr);
      gl.uniform2f(u.uGrid, atlas.cols, atlas.rows);
      gl.uniform4f(u.uPos, pos[0], pos[1], pos[2], pos[3]);
      gl.uniform4f(u.uCnt, pr.counts[0] || 1, pr.counts[1] || 1, pr.counts[2] || 1, 1);
      gl.uniform4f(u.uOff, pr.offsets[0] || 0, pr.offsets[1] || 0, pr.offsets[2] || 0, 0);
      gl.uniform1f(u.uRows, pr.rowCount);
      gl.uniform1f(u.uPitch, pr.pitch * dpr);
      gl.uniform1f(u.uStep, pr.step * dpr);
      gl.uniform1f(u.uRadius, Math.min(pr.radius, pr.cardW / 2, pr.cardH / 2) * dpr);
      gl.uniform1f(u.uBlur, pr.blur * dpr);
      gl.uniform1f(u.uStretch, pr.stretch / 100);
      gl.uniform1f(u.uDepth, pr.depth / 100);
      gl.uniform1f(u.uCurve, pr.curve / 100);
      gl.uniform1f(u.uRepeat, pr.repeatRows ? 1 : 0);
      gl.uniform1f(u.uSmear, pr.smear / 100);
      gl.uniform1f(u.uRainbow, pr.rainbow / 100);
      gl.uniform1f(u.uFade, pr.sideFade / 100);
      gl.uniform1f(u.uFadeY, pr.edgeFade / 100);
      gl.uniform1f(u.uTime, time / 1000);
      gl.uniform1f(u.uWobble, pr.wobble / 100);
      gl.uniform1f(u.uEdge, pr.edgeSpan * dpr);
      gl.uniform1f(u.uStart, clamp(pr.sharp / 100, 0, 0.95));
      gl.uniform1i(u.uTex, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    };

    const advance = (time: number) => {
      const pr = paramsRef.current;
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0;
      last = time;
      const pos = posRef.current;
      const vel = velRef.current;
      const drag = dragRef.current;
      const ease = 1 - Math.exp(-dt * 2.5);
      let moved = false;
      for (let r = 0; r < pr.rowCount; r++) {
        if (drag.active && drag.rows.indexOf(r) >= 0) continue;
        const sign = pr.dirs[r] === "rtl" ? 1 : -1;
        const paused = pr.hoverPause && hoveredRef.current;
        const target = paused ? 0 : (sign * pr.speed) / Math.max(1, pr.step);
        vel[r] += (target - vel[r]) * ease;
        if (Math.abs(vel[r]) > 0.00001) {
          pos[r] += vel[r] * dt;
          moved = true;
        }
      }
      return moved || drag.active;
    };

    const loop = (time: number) => {
      if (!alive) return;
      const moved = advance(time);
      if (moved || dirty.current || (!flat && paramsRef.current.wobble > 0)) {
        if (draw(time)) dirty.current = false;
      }
      raf = requestAnimationFrame(loop);
    };

    const kick = () => {
      if (inView) return;
      cancelAnimationFrame(raf);
      const once = () => {
        if (!alive) return;
        if (draw(performance.now())) dirty.current = false;
        else raf = requestAnimationFrame(once);
      };
      raf = requestAnimationFrame(once);
    };
    kickRef.current = kick;
    if (inView) raf = requestAnimationFrame(loop);
    else kick();
    return () => {
      alive = false;
      kickRef.current = null;
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flat, glOk, inView, dpr]);

  const rowAt = (clientY: number) => {
    const el = rootRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const y = clientY - rect.top - rect.height / 2;
    const rr = Math.floor(y / pitch + rowCount / 2);
    return repeatRows ? mod(rr, rowCount) : clamp(rr, 0, rowCount - 1);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a,button,input,textarea,select")) return;
    const picked =
      dragMode === "all" ? Array.from({ length: rowCount }, (_, i) => i) : [rowAt(e.clientY)];
    dragRef.current = {
      active: true,
      rows: picked,
      x: e.clientX,
      starts: posRef.current.slice(),
      lastX: e.clientX,
      lastT: performance.now(),
      v: 0,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const now = performance.now();
    d.v = d.v * 0.4 + ((e.clientX - d.lastX) / Math.max(1, now - d.lastT)) * 0.6;
    d.lastX = e.clientX;
    d.lastT = now;
    d.rows.forEach((r) => {
      posRef.current[r] = d.starts[r] - (e.clientX - d.x) / step;
    });
    dirty.current = true;
  };

  const onPointerUp = () => {
    const d = dragRef.current;
    if (!d.active) return;
    const fling = clamp((-d.v * 1000) / step, -25, 25);
    const stale = performance.now() - d.lastT > 80;
    d.rows.forEach((r) => {
      velRef.current[r] = stale ? 0 : fling;
    });
    d.active = false;
    setDragging(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const push = e.key === "ArrowRight" ? 4 : -4;
    for (let r = 0; r < rowCount; r++) velRef.current[r] += push;
  };

  const scale = small ? clamp(phoneTextScale, 32, 100) / 100 : 1;
  const HeadTag = headlineAs;

  const softPct = clamp(backdropSoftness, 0, 50);
  const edge = (dir: string) =>
    `linear-gradient(${dir}, transparent 0%, #000 ${softPct}%, #000 ${100 - softPct}%, transparent 100%)`;
  const panelMask =
    backdropShape === "oval"
      ? small
        ? `radial-gradient(ellipse 68% 56% at 50% 50%, #000 44%, rgba(0,0,0,0.82) 66%, transparent 100%)`
        : `radial-gradient(closest-side, #000 ${100 - softPct * 2}%, transparent 100%)`
      : `${edge("to right")}, ${edge("to bottom")}`;
  const panelW = small ? 98 : backdropWidth;
  const panelBox: React.CSSProperties = {
    width: `${clamp(panelW, 5, 100)}%`,
    height: `${clamp(small ? 82 : backdropHeight, 5, 100)}%`,
    WebkitMaskImage: panelMask,
    maskImage: panelMask,
    WebkitMaskComposite: backdropShape === "oval" ? undefined : "source-in",
    maskComposite: backdropShape === "oval" ? undefined : "intersect",
  };

  const fadeX = clamp(sideFade, 0, 40);
  const fadeY = clamp(edgeFade, 0, 40);
  const flatMask =
    `linear-gradient(to right, transparent 0%, #000 ${fadeX}%, #000 ${100 - fadeX}%, transparent 100%), ` +
    `linear-gradient(to bottom, transparent 0%, #000 ${fadeY}%, #000 ${100 - fadeY}%, transparent 100%)`;

  const showText = !children && (headline || subheadline || buttonText);

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="image marquee"
      aria-label={headline || "Johelo Studio Gallery"}
      aria-describedby={hintId}
      aria-keyshortcuts="ArrowLeft ArrowRight"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => (hoveredRef.current = true)}
      onMouseLeave={() => (hoveredRef.current = false)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={
        "relative h-full w-full select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ff6a00] " +
        className
      }
      style={{
        background,
        touchAction: draggable ? "pan-y" : "auto",
        cursor: draggable ? (dragging ? "grabbing" : "grab") : "default",
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ display: flat ? "none" : "block" }}
      />

      {flat && hasImages && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            WebkitMaskImage: flatMask,
            maskImage: flatMask,
            WebkitMaskComposite: "source-in",
            maskComposite: "intersect",
          }}
        >
          {rowLists.map((list, r) => {
            const n = list.length || 1;
            const c0 = Math.ceil(size.w / (2 * n * step)) + 1;
            const copies = c0 * 2 + 1;
            const rc = (r - (rowCount - 1) / 2) * pitch;
            const tx = size.w / 2 - cardW / 2 - (mod(posRef.current[r], n) + c0 * n) * step;
            const items: React.ReactNode[] = [];
            for (let c = 0; c < copies; c++) {
              list.forEach((p, i) => {
                const j = c * n + i;
                items.push(
                  <img
                    key={j}
                    src={p.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="absolute top-0 max-w-none object-cover"
                    style={{ left: j * step, width: cardW, height: cardH, borderRadius: radius }}
                  />
                );
              });
            }
            return (
              <div
                key={r}
                ref={flatRowRefs[r]}
                className="pointer-events-none absolute left-0 will-change-transform"
                style={{
                  top: size.h / 2 + rc - cardH / 2,
                  height: cardH,
                  width: 1,
                  transform: `translate3d(${tx.toFixed(1)}px,0,0)`,
                }}
              >
                {items}
              </div>
            );
          })}
        </div>
      )}

      {backdrop && !flat && backdropBlur > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            ...panelBox,
            backdropFilter: `blur(${small ? Math.min(backdropBlur, 8) : backdropBlur}px)`,
            WebkitBackdropFilter: `blur(${small ? Math.min(backdropBlur, 8) : backdropBlur}px)`,
          }}
        />
      )}
      {backdrop && backdropOpacity > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            ...panelBox,
            background: backdropColor || background,
            opacity: clamp(backdropOpacity, 0, 100) / 100,
          }}
        />
      )}

      {(showText || children) && (
        <div
          className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center"
          style={{ padding: small ? 20 : 32 }}
        >
          <div
            className="flex w-full flex-col items-center gap-3.5 text-center"
            style={{ maxWidth: small ? 340 : contentWidth }}
          >
            {children ? (
              <div className="pointer-events-auto">{children}</div>
            ) : (
              <>
                {headline ? (
                  <HeadTag
                    className="font-display m-0 leading-[0.96] font-normal tracking-[-0.01em] text-balance uppercase"
                    style={{ fontSize: Math.max(30, Math.round(62 * scale)), color: headlineColor }}
                  >
                    {headline}
                  </HeadTag>
                ) : null}
                {subheadline ? (
                  <p
                    className="m-0 max-w-[92%] leading-relaxed text-pretty"
                    style={{ fontSize: small ? 14 : 17, color: subheadlineColor }}
                  >
                    {subheadline}
                  </p>
                ) : null}
                {buttonText ? (
                  <a
                    href={buttonHref || "#agenda"}
                    target={buttonHref && buttonNewTab ? "_blank" : undefined}
                    rel={buttonHref && buttonNewTab ? "noopener noreferrer" : undefined}
                    className="pointer-events-auto mt-2 inline-flex min-h-[46px] items-center justify-center rounded-full px-6 py-3 text-sm font-bold whitespace-nowrap no-underline shadow-md transition-transform duration-200 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6a00] sm:px-7 sm:text-base"
                    style={{ background: buttonColor, color: buttonTextColor }}
                  >
                    {buttonText}
                  </a>
                ) : null}
              </>
            )}
          </div>
        </div>
      )}

      <p id={hintId} className="sr-only">
        Use Left and Right arrow keys or drag sideways to browse projects.
      </p>
    </div>
  );
}

export default EdgeBlurMarqueeHero;
