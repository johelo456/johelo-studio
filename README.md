# Johelo Studio · Portfolio & Consola Privada

Portafolio bilingüe (`ES` / `EN`) y consola de administración privada (**Corbel Studio**) para **Johelo Studio** (Joel Molina · Bucaramanga, Colombia).

- **Sitio en producción**: https://johelostudio.com
- **Stack**: Astro 7 (SSR en Cloudflare Workers) + React 19 + Tailwind CSS v4 + TypeScript + Motion + GSAP + WebGL Shaders.
- **Datos & Sesiones**: Cloudflare D1 (`johelo-studio-db`) + Cloudflare KV (`johelo-studio-session`).
- **Media sin consumo de almacenamiento**: Cloudinary (subida directa desde `/admin`) + YouTube *No listado* / Vimeo / Bunny.
- **Paleta oficial (Naranja Johelo)**: Carbón Cálido `#0E0C0A` · Carbón Suave `#1A1613` · Crema Cálida `#F5EFE4` · Naranja Johelo `#FF6A00` · Dorado `#FFCE3B` · Verde `#19C37D`.

## Desarrollo local

```bash
npm install
npm run dev
```

Abre `http://127.0.0.1:4321/` (portafolio) y `http://127.0.0.1:4321/admin` (consola privada).

## Despliegue a Cloudflare Workers

```bash
npm run build
npx cf deploy
```

> **Aislamiento**: Este proyecto despliega únicamente al Worker `johelo-studio` con su propia base D1 `johelo-studio-db` y KV `johelo-studio-session`.
