import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const INPUT_DIR = path.join(ROOT, "mis-proyectos", "imagenes");
const OUTPUT_DIR = path.join(ROOT, "public", "media", "projects");

const EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function slugify(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  let files = [];
  try {
    files = await fs.readdir(INPUT_DIR);
  } catch {
    console.log("No se encontró mis-proyectos/imagenes. Nada por optimizar.");
    return;
  }

  const images = files.filter((f) => EXTS.has(path.extname(f).toLowerCase()));
  if (!images.length) {
    console.log("No hay imágenes nuevas en mis-proyectos/imagenes/.");
    return;
  }

  for (const file of images) {
    const src = path.join(INPUT_DIR, file);
    const base = slugify(path.parse(file).name);
    const fullOut = path.join(OUTPUT_DIR, `${base}.webp`);
    const smOut = path.join(OUTPUT_DIR, `${base}-sm.webp`);

    await sharp(src)
      .rotate()
      .resize({ width: 1200, height: 800, fit: "cover", position: "attention" })
      .webp({ quality: 82, effort: 5 })
      .toFile(fullOut);

    await sharp(src)
      .rotate()
      .resize({ width: 540, height: 360, fit: "cover", position: "attention" })
      .webp({ quality: 76, effort: 5 })
      .toFile(smOut);

    const [sFull, sSm] = await Promise.all([fs.stat(fullOut), fs.stat(smOut)]);
    console.log(
      `✓ ${file} -> /media/projects/${base}.webp (${Math.round(sFull.size / 1024)} KB) + -sm.webp (${Math.round(sSm.size / 1024)} KB)`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
