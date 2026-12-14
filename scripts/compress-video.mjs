import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = process.cwd();
const INPUT_DIR = path.join(ROOT, "mis-proyectos", "videos");
const OUTPUT_DIR = path.join(ROOT, "mis-proyectos", "videos-listos");
const POSTER_DIR = path.join(ROOT, "public", "media", "projects");

const EXTS = new Set([".mp4", ".mov", ".mkv", ".webm", ".m4v"]);

function slugify(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", args, { stdio: "inherit" });
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg salió con código ${code}`))
    );
  });
}

async function main() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.mkdir(POSTER_DIR, { recursive: true });

  let files = [];
  try {
    files = await fs.readdir(INPUT_DIR);
  } catch {
    console.log("No se encontró mis-proyectos/videos.");
    return;
  }

  const videos = files.filter((f) => EXTS.has(path.extname(f).toLowerCase()));
  if (!videos.length) {
    console.log("Coloca tus videos (.mp4 / .mov) en mis-proyectos/videos/ y vuelve a correr este comando.");
    return;
  }

  for (const file of videos) {
    const src = path.join(INPUT_DIR, file);
    const base = slugify(path.parse(file).name);
    const outMp4 = path.join(OUTPUT_DIR, `${base}.mp4`);
    const outPoster = path.join(POSTER_DIR, `${base}-poster.webp`);

    console.log(`\nComprimiendo ${file} para carga instantánea en Cloudflare R2...`);
    await runFfmpeg([
      "-y",
      "-i",
      src,
      "-vf",
      "scale='min(1280,iw)':-2",
      "-c:v",
      "libx264",
      "-profile:v",
      "main",
      "-level",
      "4.0",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "24",
      "-preset",
      "slow",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      outMp4,
    ]);

    await runFfmpeg([
      "-y",
      "-ss",
      "00:00:01.000",
      "-i",
      outMp4,
      "-vframes",
      "1",
      "-vf",
      "scale=900:-2",
      outPoster,
    ]);

    const stat = await fs.stat(outMp4);
    console.log(
      `✓ Listo: mis-proyectos/videos-listos/${base}.mp4 (${(stat.size / (1024 * 1024)).toFixed(2)} MB) + poster en /media/projects/${base}-poster.webp`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
