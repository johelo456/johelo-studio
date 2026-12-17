"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";

export interface CircularGalleryItem {
  id?: string;
  image: string;
  text?: string;
  description?: string;
  alt?: string;
}

export interface CircularGalleryProps {
  items: CircularGalleryItem[];
  bend?: number;
  textColor?: string;
  borderRadius?: number;
  font?: string;
  scrollSpeed?: number;
  scrollEase?: number;
  itemSize?: number;
  itemAspect?: number;
  gap?: number;
  wave?: number;
  fadeEdges?: number;
  shadow?: number;
  grayscale?: boolean;
  showTitles?: boolean;
  snap?: boolean;
  autoScroll?: number;
  openOnClick?: boolean;
  intro?: boolean;
  onItemClick?: (item: CircularGalleryItem, index: number, isAlreadyActive: boolean) => void;
  onActiveChange?: (index: number) => void;
  onUnsupported?: () => void;
  dpr?: number;
  className?: string;
  style?: React.CSSProperties;
}

const DEFAULT_FONT = '700 22px "Unbounded", "Inter Tight", sans-serif';
const SEGMENTS_X = 28;
const SEGMENTS_Y = 20;
const INTRO_SECONDS = 1.1;
const WORLD_HEIGHT = 16.57;

const STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

const VERTEX = `#version 300 es
in vec2 aPosition;
uniform vec2 uResolution;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform float uAngle;
uniform float uPad;
uniform float uWave;
uniform float uWaveTime;
uniform float uFocal;
out vec2 vLocal;
void main() {
  vec2 local = aPosition * (uSize + 2.0 * uPad);
  vec2 unit = local / max(uSize, vec2(1.0));
  float z = uWave * (sin(unit.x * 4.0 + uWaveTime) + cos(unit.y * 2.0 + uWaveTime)) * 0.5;
  float depth = uFocal / max(uFocal - z, 1.0);
  float c = cos(uAngle);
  float s = sin(uAngle);
  vec2 turned = vec2(c * local.x - s * local.y, s * local.x + c * local.y);
  vLocal = local;
  gl_Position = vec4((uCenter + turned * depth) / (uResolution * 0.5), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uResolution;
uniform vec2 uSize;
uniform float uRadius;
uniform float uImageAspect;
uniform float uReady;
uniform vec3 uPlaceholder;
uniform float uGray;
uniform float uDim;
uniform float uAlpha;
uniform float uRing;
uniform vec3 uRingColor;
uniform float uRingWidth;
uniform float uRingGap;
uniform float uFade;
uniform float uShadow;
uniform float uBlur;
uniform vec2 uShadowOffset;
in vec2 vLocal;
out vec4 outColor;

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

float edgeFade() {
  if (uFade <= 0.0) return 1.0;
  float u = gl_FragCoord.x / uResolution.x;
  return smoother(u / uFade) * smoother((1.0 - u) / uFade);
}

void main() {
  vec2 extent = uSize * 0.5;
  if (uShadow > 0.0) {
    float d = roundBox(vLocal - uShadowOffset, extent, uRadius);
    float a = uShadow * (1.0 - smoothstep(-uBlur, uBlur, d)) * uAlpha * edgeFade();
    outColor = vec4(0.0, 0.0, 0.0, a);
    return;
  }
  float d = roundBox(vLocal, extent, uRadius);
  float pixel = max(length(vec2(dFdx(d), dFdy(d))), 1e-4);
  float cover = clamp(0.5 - d / pixel, 0.0, 1.0);
  vec2 uv = vLocal / uSize + 0.5;
  float aspect = uSize.x / uSize.y;
  vec2 crop = aspect > uImageAspect ? vec2(1.0, uImageAspect / aspect) : vec2(aspect / uImageAspect, 1.0);
  vec3 image = texture(uTexture, (uv - 0.5) * crop + 0.5).rgb;
  vec3 color = mix(uPlaceholder, image, uReady);
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(color, vec3(luma), uGray) * (1.0 - uDim);
  float body = cover * mix(0.12, 1.0, uReady);
  float band = abs(d - uRingGap - uRingWidth * 0.5) - uRingWidth * 0.5;
  float ring = clamp(0.5 - band / pixel, 0.0, 1.0) * uRing;
  vec4 card = vec4(color * body, body);
  vec4 outline = vec4(uRingColor * ring, ring);
  outColor = (card + outline * (1.0 - card.a)) * uAlpha * edgeFade();
}`;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const wrap = (v: number, len: number) => ((v % len) + len) % len;

function fontScale(font: string): number {
  const m = String(font).match(/(\d+(?:\.\d+)?)px/);
  return m ? parseFloat(m[1]) / 30 : 1;
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
  gl.deleteShader(sh);
  return null;
}

function linkProgram(gl: WebGL2RenderingContext) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, "aPosition");
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
  }
  return { program, uniforms };
}

interface TextureEntry {
  texture: WebGLTexture | null;
  aspect: number;
  ready: number;
  loaded: boolean;
}

interface CardDraw {
  slot: number;
  index: number;
  item: CircularGalleryItem;
  entry: TextureEntry;
  x: number;
  y: number;
  angle: number;
  w: number;
  h: number;
  radius: number;
  alpha: number;
  dim: number;
  gray: number;
  focus: number;
  labelAlpha: number;
  labelSize: number;
  frame: { width: number; height: number; y: number; titleSpace: number };
}

export interface CircularGalleryHandle {
  step: (delta: number) => void;
  focusIndex: (index: number) => void;
}

/**
 * WebGL2 Arched 3D Circular Gallery (adapted from React Bits CircularGallery):
 * - True GPU wave ripples during swipe (`uWave`), circular arc bend, SDF rounded edges,
 *   soft drop shadow, smooth inertia & snap, and clean mobile `touch-action: pan-y`.
 * - Fires `onUnsupported` if WebGL2 is absent so parent can show seamless CSS fallback.
 */
export const CircularGallery = React.forwardRef<CircularGalleryHandle, CircularGalleryProps>(
  function CircularGallery(
    {
      items,
      bend = 2.4,
      textColor = "#f5efe4",
      borderRadius = 0.07,
      font = DEFAULT_FONT,
      scrollSpeed = 2,
      scrollEase = 0.06,
      itemSize = 1.08,
      itemAspect = 0.76,
      gap = 0.2,
      wave = 0.85,
      fadeEdges = 0.14,
      shadow = 0.3,
      grayscale = false,
      showTitles = false,
      snap = true,
      autoScroll = 0.28,
      openOnClick = false,
      intro = true,
      onItemClick,
      onActiveChange,
      onUnsupported,
      dpr,
      className = "",
      style,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const labelsRef = useRef<HTMLDivElement>(null);
    const buttonsRef = useRef<Array<HTMLButtonElement | null>>([]);
    const engineRef = useRef<{
      wake: () => void;
      step: (delta: number) => void;
      focus: (index: number) => void;
    } | null>(null);

    const [active, setActive] = useState(0);
    const list = items.length ? items : [];

    const settingsRef = useRef({
      items: list,
      bend,
      textColor,
      borderRadius: clamp(borderRadius, 0, 0.5),
      font,
      scrollSpeed: Math.max(0, scrollSpeed),
      scrollEase: clamp(scrollEase, 0.001, 1),
      itemSize: clamp(itemSize, 0.2, 2),
      itemAspect: clamp(itemAspect, 0.2, 5),
      gap: Math.max(0, gap),
      wave: Math.max(0, wave),
      fadeEdges: clamp(fadeEdges, 0, 0.5),
      shadow: clamp(shadow, 0, 1),
      grayscale,
      showTitles,
      snap,
      autoScroll,
      openOnClick,
      intro,
      onItemClick,
      onActiveChange,
      dpr,
    });
    settingsRef.current = {
      items: list,
      bend,
      textColor,
      borderRadius: clamp(borderRadius, 0, 0.5),
      font,
      scrollSpeed: Math.max(0, scrollSpeed),
      scrollEase: clamp(scrollEase, 0.001, 1),
      itemSize: clamp(itemSize, 0.2, 2),
      itemAspect: clamp(itemAspect, 0.2, 5),
      gap: Math.max(0, gap),
      wave: Math.max(0, wave),
      fadeEdges: clamp(fadeEdges, 0, 0.5),
      shadow: clamp(shadow, 0, 1),
      grayscale,
      showTitles,
      snap,
      autoScroll,
      openOnClick,
      intro,
      onItemClick,
      onActiveChange,
      dpr,
    };

    React.useImperativeHandle(ref, () => ({
      step: (delta: number) => engineRef.current?.step(delta),
      focusIndex: (index: number) => engineRef.current?.focus(index),
    }));

    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      const labelLayer = labelsRef.current;
      const gl = canvas?.getContext("webgl2", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
      });
      if (!container || !canvas || !labelLayer || !gl) {
        onUnsupported?.();
        return undefined;
      }

      const program = linkProgram(gl);
      if (!program) {
        onUnsupported?.();
        return undefined;
      }
      const u = program.uniforms;

      const vertices: number[] = [];
      for (let y = 0; y <= SEGMENTS_Y; y++) {
        for (let x = 0; x <= SEGMENTS_X; x++) {
          vertices.push(x / SEGMENTS_X - 0.5, y / SEGMENTS_Y - 0.5);
        }
      }
      const indices: number[] = [];
      for (let y = 0; y < SEGMENTS_Y; y++) {
        for (let x = 0; x < SEGMENTS_X; x++) {
          const a = y * (SEGMENTS_X + 1) + x;
          const b = a + 1;
          const c = a + SEGMENTS_X + 1;
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }

      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vertexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

      const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
      const blank = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, blank);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([26, 22, 19, 255])
      );

      const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const colorCache = new Map<string, [number, number, number]>();
      const parseColor = (val: string): [number, number, number] => {
        if (colorCache.has(val)) return colorCache.get(val)!;
        let rgb: [number, number, number] = [0.96, 0.94, 0.89];
        if (probe) {
          probe.clearRect(0, 0, 1, 1);
          probe.fillStyle = "#f5efe4";
          probe.fillStyle = val;
          probe.fillRect(0, 0, 1, 1);
          const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
          rgb = [r / 255, g / 255, b / 255];
        }
        colorCache.set(val, rgb);
        return rgb;
      };

      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      const textures = new Map<string, TextureEntry>();
      const view = { width: 1, height: 1, ratio: 1 };
      const state = {
        scroll: 0,
        target: 0,
        velocity: 0,
        intro: settingsRef.current.intro && !reduce ? 0 : 1,
        waveTime: 0,
        ring: 0,
        keyboard: false,
        hovered: null as number | null,
        hover: new Map<number, number>(),
        drag: null as null | {
          id: number;
          x0: number;
          y0: number;
          start: number;
          moved: boolean;
          samples: { x: number; t: number }[];
          p: { x: number; y: number };
        },
        lastInput: 0,
        active: 0,
        spacing: 1,
      };

      let cards: CardDraw[] = [];
      let pool: { el: HTMLSpanElement; slot: number | null; font: string; text: string }[] = [];
      let raf = 0;
      let last = 0;
      let visible = true;
      let snapTimer = 0;
      let lastItems: CircularGalleryItem[] | null = null;
      let resizePending = false;

      const textureFor = (url: string): TextureEntry => {
        const existing = textures.get(url);
        if (existing) return existing;
        const entry: TextureEntry = { texture: null, aspect: 0.78, ready: 0, loaded: false };
        textures.set(url, entry);
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.decoding = "async";
        img.onload = () => {
          if (!textures.has(url)) return;
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          if (anisotropy) {
            const max = gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
            gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max));
          }
          entry.texture = tex;
          entry.aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
          entry.loaded = true;
          wake();
        };
        img.src = url;
        return entry;
      };

      const prune = (curr: CircularGalleryItem[]) => {
        const keep = new Set(curr.map((it) => it.image));
        textures.forEach((entry, url) => {
          if (keep.has(url)) return;
          if (entry.texture) gl.deleteTexture(entry.texture);
          textures.delete(url);
        });
      };

      const measure = () => {
        const s = settingsRef.current;
        const height = 0.72 * view.height * s.itemSize;
        const width = height * s.itemAspect;
        const scale = Math.min(1, (view.width * 0.66) / Math.max(width, 1));
        return { w: width * scale, h: height * scale, spacing: width * scale * (1 + s.gap) };
      };

      const arcOf = (x: number) => {
        const s = settingsRef.current;
        if (!s.bend) return { y: 0, angle: 0 };
        const depth = (Math.abs(s.bend) * view.height) / WORLD_HEIGHT;
        const half = Math.max(view.width, view.height * 1.45) / 2;
        const radius = (half * half + depth * depth) / (2 * depth);
        const reach = Math.min(Math.abs(x), half, radius * 0.999);
        const arc = radius - Math.sqrt(radius * radius - reach * reach);
        const angle = Math.sign(x) * Math.asin(reach / radius);
        return s.bend > 0 ? { y: -arc, angle: -angle } : { y: arc, angle };
      };

      const ensurePool = (spacing: number) => {
        const size = Math.ceil(view.width / Math.max(spacing, 1)) + 6;
        if (pool.length === size) return;
        labelLayer.replaceChildren();
        pool = Array.from({ length: size }, () => {
          const el = document.createElement("span");
          el.className = "circular-gallery-label";
          el.style.opacity = "0";
          labelLayer.appendChild(el);
          return { el, slot: null, font: "", text: "" };
        });
      };

      const layout = () => {
        const s = settingsRef.current;
        const curr = s.items;
        const count = curr.length;
        const { w, h, spacing } = measure();
        state.spacing = spacing;
        if (!count) return { w, h, spacing };

        const introEase = 1 - Math.pow(1 - state.intro, 3);
        const scroll = state.scroll + (1 - introEase) * spacing * 1.4;
        const baseLabel = h * 0.068 * fontScale(s.font);
        const first = Math.floor((scroll - view.width / 2 - spacing * 2) / spacing);
        const lastSlot = Math.ceil((scroll + view.width / 2 + spacing * 2) / spacing);

        const next: CardDraw[] = [];
        for (let slot = first; slot <= lastSlot; slot++) {
          const index = wrap(slot, count);
          const item = curr[index];
          const entry = textureFor(item.image);
          const x = slot * spacing - scroll;
          const arc = arcOf(x);
          const order = Math.abs(slot * spacing - state.scroll) / Math.max(spacing, 1);
          const shown = ease(clamp(state.intro * 2.2 - order * 0.22, 0, 1));
          const hover = state.hover.get(slot) || 0;
          const centerBoost = clamp(1 - Math.abs(x) / Math.max(spacing * 1.2, 1), 0, 1);
          const lift = 1 + hover * 0.03 + centerBoost * 0.06;

          next.push({
            slot,
            index,
            item,
            entry,
            x,
            y: arc.y - (1 - shown) * h * 0.16 + centerBoost * 6,
            angle: arc.angle,
            w: w * lift,
            h: h * lift,
            radius: s.borderRadius * Math.min(w, h),
            alpha: shown,
            dim: (1 - centerBoost) * 0.22,
            gray: s.grayscale ? 1 - centerBoost : 0,
            focus: 0,
            labelAlpha: 1,
            labelSize: baseLabel,
            frame: { width: w, height: h, y: 0, titleSpace: 0 },
          });
        }
        next.sort((a, b) => Math.abs(b.x) - Math.abs(a.x));
        cards = next;
        return { w, h, spacing };
      };

      const draw = (metrics: { w: number; h: number; spacing: number }) => {
        const s = settingsRef.current;
        const ratio = view.ratio;
        const speed = Math.min(Math.abs(state.velocity) / Math.max(metrics.spacing * 4, 1), 1);
        const wavePx = reduce ? 0 : s.wave * speed * view.height * 0.08 * ratio;

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(program.program);
        gl.bindVertexArray(vao);
        gl.uniform2f(u.uResolution, canvas.width, canvas.height);
        gl.uniform1f(u.uFocal, view.height * 1.207 * ratio);
        gl.uniform1f(u.uWaveTime, state.waveTime);
        gl.uniform1f(u.uFade, s.fadeEdges);
        gl.uniform3fv(u.uPlaceholder, parseColor("#231d18"));
        gl.uniform3fv(u.uRingColor, parseColor("#ff6a00"));
        gl.uniform1f(u.uRingWidth, 2.2 * ratio);
        gl.uniform1f(u.uRingGap, 2.5 * ratio);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(u.uTexture, 0);

        const count = SEGMENTS_X * SEGMENTS_Y * 6;
        const blur = Math.max(10, metrics.h * 0.09) * ratio;

        const place = (card: CardDraw) => {
          gl.uniform2f(u.uCenter, card.x * ratio, card.y * ratio);
          gl.uniform2f(u.uSize, card.w * ratio, card.h * ratio);
          gl.uniform1f(u.uAngle, card.angle);
          gl.uniform1f(u.uRadius, Math.min(card.radius, card.w / 2, card.h / 2) * ratio);
          gl.uniform1f(u.uWave, wavePx);
          gl.uniform1f(u.uAlpha, card.alpha);
        };

        if (s.shadow > 0) {
          gl.uniform1f(u.uShadow, s.shadow);
          gl.uniform1f(u.uBlur, blur);
          gl.uniform2f(u.uShadowOffset, 0, -blur * 0.45);
          gl.uniform1f(u.uPad, blur * 1.5);
          gl.bindTexture(gl.TEXTURE_2D, blank);
          cards.forEach((card) => {
            place(card);
            gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
          });
        }

        gl.uniform1f(u.uShadow, 0);
        gl.uniform1f(u.uPad, 10 * ratio);
        cards.forEach((card) => {
          place(card);
          const entry = card.entry;
          gl.bindTexture(gl.TEXTURE_2D, entry.texture || blank);
          gl.uniform1f(u.uImageAspect, entry.aspect);
          gl.uniform1f(u.uReady, entry.ready);
          gl.uniform1f(u.uGray, card.gray);
          gl.uniform1f(u.uDim, card.dim);
          // Subtle Johelo orange rim highlight on centered card
          const isCenterSlot = card.slot === state.active;
          gl.uniform1f(u.uRing, isCenterSlot ? 0.92 : 0);
          gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
        });
      };

      const placeLabels = (metrics: { w: number; h: number; spacing: number }) => {
        const s = settingsRef.current;
        if (!s.showTitles) {
          if (pool.length) {
            pool.forEach((entry) => {
              if (entry.el.style.opacity !== "0") entry.el.style.opacity = "0";
            });
          }
          return;
        }
        ensurePool(metrics.spacing);
        const used = new Set<(typeof pool)[number]>();
        cards.forEach((card) => {
          if (!card.item.text) return;
          const entry = pool[wrap(card.slot, pool.length)];
          used.add(entry);
          if (entry.slot !== card.slot || entry.text !== card.item.text) {
            entry.slot = card.slot;
            entry.text = card.item.text;
            entry.el.textContent = card.item.text;
          }
          if (entry.font !== s.font) {
            entry.font = s.font;
            entry.el.style.font = s.font;
          }
          const offset = card.h / 2 + card.labelSize * 1.1;
          const cssX = view.width / 2 + card.x + Math.sin(card.angle) * offset;
          const cssY = view.height / 2 - (card.y - Math.cos(card.angle) * offset);
          entry.el.style.fontSize = `${card.labelSize}px`;
          entry.el.style.color = s.textColor;
          entry.el.style.transform = `translate(${cssX}px, ${cssY}px) translate(-50%, -50%) rotate(${-card.angle}rad)`;
          entry.el.style.opacity = String(card.alpha);
        });
        pool.forEach((entry) => {
          if (!used.has(entry) && entry.el.style.opacity !== "0") entry.el.style.opacity = "0";
        });
      };

      const nearest = () => Math.round(state.target / Math.max(state.spacing, 1));

      const setSlot = (slot: number, announce = true) => {
        const s = settingsRef.current;
        state.target = slot * state.spacing;
        if (slot !== state.active && s.items.length) {
          state.active = slot;
          const index = wrap(slot, s.items.length);
          if (announce) setActive(index);
          s.onActiveChange?.(index);
        }
        wake();
      };

      const frame = (now: number) => {
        raf = 0;
        if (resizePending) {
          resizePending = false;
          applyResize();
        }
        if (!visible || document.hidden) return;
        const s = settingsRef.current;
        const dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;

        if (s.items !== lastItems) {
          lastItems = s.items;
          prune(s.items);
          s.items.forEach((item) => textureFor(item.image));
        }

        const idle = now - state.lastInput > 2600;
        const auto = Boolean(s.autoScroll && !reduce && !state.drag && state.hovered === null && idle);
        if (auto) state.target += s.autoScroll * state.spacing * 0.22 * dt;

        const follow = reduce ? 1 : 1 - Math.pow(1 - s.scrollEase, dt * 60);
        const before = state.scroll;
        state.scroll += (state.target - state.scroll) * follow;
        if (Math.abs(state.target - state.scroll) < 0.05) state.scroll = state.target;

        const velocity = (state.scroll - before) / dt;
        state.velocity += (velocity - state.velocity) * (1 - Math.exp(-dt / 0.08));
        if (Math.abs(state.velocity) < 0.5) state.velocity = 0;
        state.waveTime += dt * 2.4;

        if (state.intro < 1) state.intro = Math.min(1, state.intro + dt / INTRO_SECONDS);

        let settling = false;
        textures.forEach((entry) => {
          if (!entry.loaded || entry.ready >= 1) return;
          entry.ready = reduce ? 1 : Math.min(1, entry.ready + dt / 0.36);
          settling = true;
        });

        const slot = auto ? Math.round(state.scroll / Math.max(state.spacing, 1)) : nearest();
        if (slot !== state.active && !state.drag && s.items.length) {
          state.active = slot;
          const index = wrap(slot, s.items.length);
          setActive(index);
          s.onActiveChange?.(index);
        }

        const metrics = layout();
        draw(metrics);
        placeLabels(metrics);

        const moving =
          (Boolean(s.autoScroll) && !reduce) ||
          state.scroll !== state.target ||
          state.velocity !== 0 ||
          state.intro < 1 ||
          settling;
        if (moving) raf = requestAnimationFrame(frame);
        else last = 0;
      };

      function wake() {
        if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
      }

      const applyResize = () => {
        const s = settingsRef.current;
        view.width = Math.max(1, container.clientWidth);
        view.height = Math.max(1, container.clientHeight);
        view.ratio = Math.min(s.dpr || window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(view.width * view.ratio));
        canvas.height = Math.max(1, Math.round(view.height * view.ratio));
        const before = state.spacing;
        const { spacing } = measure();
        if (before > 1 && spacing !== before) {
          state.scroll = (state.scroll / before) * spacing;
          state.target = (state.target / before) * spacing;
        }
        state.spacing = spacing;
      };

      const resize = () => {
        resizePending = true;
        wake();
      };

      const point = (ev: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        return {
          x: ev.clientX - rect.left - rect.width / 2,
          y: rect.height / 2 - (ev.clientY - rect.top),
        };
      };

      const hit = ({ x, y }: { x: number; y: number }) => {
        for (let i = cards.length - 1; i >= 0; i--) {
          const card = cards[i];
          if (card.alpha < 0.05) continue;
          const dx = x - card.x;
          const dy = y - card.y;
          const c = Math.cos(-card.angle);
          const s = Math.sin(-card.angle);
          const lx = c * dx - s * dy;
          const ly = s * dx + c * dy;
          if (Math.abs(lx) <= card.w / 2 && Math.abs(ly) <= card.h / 2) return card;
        }
        return null;
      };

      const snapNow = () => {
        if (!settingsRef.current.snap) return;
        setSlot(nearest());
      };

      const onPointerDown = (ev: PointerEvent) => {
        if (ev.button !== 0) return;
        state.drag = {
          id: ev.pointerId,
          x0: ev.clientX,
          y0: ev.clientY,
          start: state.target,
          moved: false,
          samples: [],
          p: point(ev),
        };
        state.lastInput = performance.now();
        wake();
      };

      const onPointerMove = (ev: PointerEvent) => {
        const drag = state.drag;
        if (!drag || drag.id !== ev.pointerId) return;
        const dx = ev.clientX - drag.x0;
        const dy = ev.clientY - drag.y0;
        if (!drag.moved && Math.hypot(dx, dy) > 6) {
          if (Math.abs(dy) > Math.abs(dx) && ev.pointerType !== "mouse") {
            state.drag = null;
            return;
          }
          drag.moved = true;
          container.setPointerCapture?.(ev.pointerId);
          container.setAttribute("data-dragging", "");
        }
        if (drag.moved) {
          state.target = drag.start - dx * (settingsRef.current.scrollSpeed / 2);
          drag.samples.push({ x: ev.clientX, t: performance.now() });
          if (drag.samples.length > 6) drag.samples.shift();
          state.lastInput = performance.now();
          wake();
        }
      };

      const onPointerUp = (ev: PointerEvent) => {
        const drag = state.drag;
        if (!drag || drag.id !== ev.pointerId) return;
        state.drag = null;
        container.removeAttribute("data-dragging");
        if (container.hasPointerCapture?.(ev.pointerId)) container.releasePointerCapture(ev.pointerId);
        if (drag.moved) {
          const samples = drag.samples;
          if (samples.length > 1) {
            const a = samples[0];
            const b = samples[samples.length - 1];
            const span = Math.max(b.t - a.t, 16);
            const speed = ((b.x - a.x) / span) * 1000;
            state.target -= speed * 0.16 * (settingsRef.current.scrollSpeed / 2);
          }
          snapNow();
          try {
            if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(7);
          } catch {
            // ignore
          }
          return;
        }
        const card = hit(drag.p);
        if (!card) return;
        const isAlreadyActive = card.slot === state.active;
        if (!isAlreadyActive) {
          setSlot(card.slot);
        }
        settingsRef.current.onItemClick?.(card.item, card.index, isAlreadyActive);
      };

      const onPointerCancel = (ev: PointerEvent) => {
        if (state.drag && state.drag.id === ev.pointerId) {
          state.drag = null;
          container.removeAttribute("data-dragging");
          snapNow();
        }
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        const stp = STEPS[ev.key];
        if (!stp) return;
        ev.preventDefault();
        state.lastInput = performance.now();
        setSlot(nearest() + stp);
      };

      const onVisibility = () => {
        last = 0;
        wake();
      };

      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
      const intersection = new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) {
          last = 0;
          wake();
        }
      });
      intersection.observe(container);

      container.addEventListener("pointerdown", onPointerDown);
      container.addEventListener("pointermove", onPointerMove);
      container.addEventListener("pointerup", onPointerUp);
      container.addEventListener("pointercancel", onPointerCancel);
      container.addEventListener("keydown", onKeyDown);
      document.addEventListener("visibilitychange", onVisibility);

      lastItems = settingsRef.current.items;
      lastItems.forEach((item) => textureFor(item.image));
      resize();

      const slotFor = (index: number) => {
        const cnt = Math.max(1, settingsRef.current.items.length);
        const slot = nearest();
        const base = slot - wrap(slot, cnt) + index;
        return [base - cnt, base, base + cnt].reduce((best, value) =>
          Math.abs(value - slot) < Math.abs(best - slot) ? value : best
        );
      };

      engineRef.current = {
        wake,
        step: (delta: number) => {
          state.lastInput = performance.now();
          setSlot(nearest() + delta);
        },
        focus: (index: number) => {
          state.lastInput = performance.now();
          setSlot(slotFor(index), true);
        },
      };

      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(snapTimer);
        engineRef.current = null;
        resizeObserver.disconnect();
        intersection.disconnect();
        container.removeEventListener("pointerdown", onPointerDown);
        container.removeEventListener("pointermove", onPointerMove);
        container.removeEventListener("pointerup", onPointerUp);
        container.removeEventListener("pointercancel", onPointerCancel);
        container.removeEventListener("keydown", onKeyDown);
        document.removeEventListener("visibilitychange", onVisibility);
        labelLayer.replaceChildren();
        textures.forEach((entry) => entry.texture && gl.deleteTexture(entry.texture));
        gl.deleteTexture(blank);
        gl.deleteProgram(program.program);
        gl.deleteBuffer(vertexBuffer);
        gl.deleteBuffer(indexBuffer);
        gl.deleteVertexArray(vao);
        if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
    }, []);

    useEffect(() => {
      engineRef.current?.wake();
    });

    return (
      <div
        ref={containerRef}
        className={`circular-gallery ${className}`.trim()}
        style={{ color: textColor, ...style }}
        role="region"
        aria-roledescription="carousel"
        aria-label="Portafolio interactivo"
      >
        <canvas ref={canvasRef} className="circular-gallery-canvas" aria-hidden="true" />
        <div ref={labelsRef} className="circular-gallery-labels" aria-hidden="true" />
        <ul className="circular-gallery-hidden">
          {list.map((item, idx) => (
            <li key={`${item.image}-${idx}`}>
              <button
                type="button"
                ref={(el) => {
                  buttonsRef.current[idx] = el;
                }}
                tabIndex={idx === active ? 0 : -1}
                aria-current={idx === active ? "true" : undefined}
                onClick={() => onItemClick?.(item, idx, idx === active)}
              >
                {item.text || item.alt || `Proyecto ${idx + 1}`}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
);

export default CircularGallery;
