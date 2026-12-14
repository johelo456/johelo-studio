# Guía del Hero — Camino A (Showreel de Impacto Dual)

El Hero de Johelo Studio funciona en **modo inteligente dual**:

1. **Hoy (sin subir video todavía):** corre una secuencia cinematográfica de cortes rápidos en código puro con tus piezas reales — **nunca se rompe ni queda en blanco**.
2. **Cuando subas tu mini-reel de DaVinci Resolve (Camino A):** el Hero reproduce tu video silencioso en loop infinito y muestra la portada WebP instantánea mientras carga (si un celular tiene red lenta o falla, vuelve solo al modo código).

---

## Cómo exportar tu Mini-Reel de 6–8s en DaVinci Resolve

- **Duración:** `6 a 8 segundos` (cortes ágiles cada `0.8s`: video comercial → empaque → logo/identidad → web).
- **Audio:** **Sin pista de audio** (desmarca "Export Audio" para ahorrar peso).
- **Formato:** `MP4 (H.264)` · `24 fps` o `30 fps`.
- **Resolución recomendada:** `1440 × 620` (cinematográfico 21:9) o `1280 × 720` (16:9 estándar — se encuadra perfecto en PC y celular).
- **Peso objetivo:** **`< 1.5 MB`** (si pesa más, déjalo en `mis-proyectos/videos/` y corre `npm run compress:video` para dejarlo liviano con `+faststart`).

## Cómo activarlo sin tocar código

1. Entra a tu panel **`/admin`** → pestaña **Ajustes**.
2. En el bloque **Showreel del Hero — Camino A**, haz clic en **«Subir Showreel MP4»** (se guarda directo en Cloudflare R2).
3. Pulsa **«Guardar cambios»** y recarga el inicio (`/`). ¡Listo!
