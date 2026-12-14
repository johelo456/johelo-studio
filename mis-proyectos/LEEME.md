# Carpeta de Recursos — Johelo Studio

Deja aquí tus archivos originales cuando quieras agregar nuevos trabajos al portfolio:

- **`imagenes/`** → Suelta aquí tus fotos, mockups de empaques, capturas de páginas web o portadas de videos (`.jpg`, `.png`, `.webp`).
  - Luego ejecuta `npm run optimize:media` (o pídemelo) para convertirlas automáticamente a WebP ultraliviano para celulares viejos y copiarlas a `public/media/projects/`.
- **`videos/`** → Suelta aquí tus videos editados originales (`.mp4`, `.mov`).
  - Luego ejecuta `npm run compress:video` para generar copias optimizadas (`H.264 + faststart`, livianas para web) dentro de `videos-listos/` y subirlas directo a **Cloudflare R2** (o desde tu Panel Admin `/admin`).

> Nota: Esta carpeta `mis-proyectos/` está en `.gitignore` para que tus archivos pesados originales nunca sobrecarguen GitHub ni el despliegue de la página.
