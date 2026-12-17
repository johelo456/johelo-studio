import { env } from "cloudflare:workers";
import {
  DEFAULT_PLANS,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  buildDefaultAvailability,
} from "./default-data";
import type {
  AvailabilityDay,
  BookingItem,
  BookingStatus,
  ChatMessageItem,
  GoogleReviewItem,
  LinkAttachment,
  MeetingMode,
  PlanBillingKind,
  PlanItem,
  PortfolioPayload,
  ProjectCategory,
  ProjectItem,
  ReviewSource,
  ReviewsPublicState,
  ServiceItem,
  SiteSettings,
  StudioEventItem,
} from "./types";

function getDB(): D1Database | null {
  try {
    return env?.DB ?? null;
  } catch {
    return null;
  }
}

export function getMediaBucket(): R2Bucket | null {
  try {
    return (env as unknown as { MEDIA?: R2Bucket })?.MEDIA ?? null;
  } catch {
    return null;
  }
}

interface PlanRow {
  id: string;
  sort_order: number;
  billing_kind: PlanBillingKind;
  is_popular: number;
  published: number;
  name_es: string;
  name_en: string;
  desc_es: string;
  desc_en: string;
  price_cop: number;
  price_usd: number;
  period_es: string;
  period_en: string;
  features_es: string;
  features_en: string;
}

interface MessageRow {
  id: string;
  booking_id: string;
  sender: "client" | "studio";
  body: string;
  links_json: string;
  read_by_studio: number;
  created_at: string;
}

function parseJsonArray<T>(raw: string, fallback: T[]): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

interface ProjectRow extends Omit<ProjectItem, "gallery_images"> {
  gallery_images_json?: string;
}

function rowToProject(row: ProjectRow): ProjectItem {
  const { gallery_images_json, ...rest } = row;
  return {
    ...rest,
    gallery_images: gallery_images_json ? parseJsonArray<string>(gallery_images_json, []) : [],
  };
}

function rowToPlan(row: PlanRow): PlanItem {
  return {
    ...row,
    features_es: parseJsonArray<string>(row.features_es, []),
    features_en: parseJsonArray<string>(row.features_en, []),
  };
}

function rowToMessage(row: MessageRow): ChatMessageItem {
  return {
    id: row.id,
    booking_id: row.booking_id,
    sender: row.sender,
    body: row.body,
    links: parseJsonArray<LinkAttachment>(row.links_json, []),
    read_by_studio: row.read_by_studio,
    created_at: row.created_at,
  };
}

let schemaBootstrapped = false;

async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaBootstrapped) return;

  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      brand_name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      whatsapp_display TEXT NOT NULL,
      email TEXT NOT NULL,
      city_es TEXT NOT NULL,
      city_en TEXT NOT NULL,
      instagram_url TEXT NOT NULL,
      behance_url TEXT NOT NULL,
      hero_greeting_es TEXT NOT NULL,
      hero_greeting_en TEXT NOT NULL,
      hero_name TEXT NOT NULL,
      hero_bio_es TEXT NOT NULL,
      hero_bio_en TEXT NOT NULL,
      hero_cta_es TEXT NOT NULL,
      hero_cta_en TEXT NOT NULL,
      hero_video_url TEXT NOT NULL DEFAULT '',
      marquee_headline_es TEXT NOT NULL,
      marquee_headline_en TEXT NOT NULL,
      marquee_sub_es TEXT NOT NULL,
      marquee_sub_en TEXT NOT NULL,
      availability_note_es TEXT NOT NULL,
      availability_note_en TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL CHECK (category IN ('web', 'video', 'identity', 'packaging')),
      featured INTEGER NOT NULL DEFAULT 1,
      published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      title_es TEXT NOT NULL,
      title_en TEXT NOT NULL,
      client_name TEXT NOT NULL,
      year TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      cover_image_sm TEXT NOT NULL,
      video_url TEXT DEFAULT '',
      live_url TEXT DEFAULT '',
      problem_es TEXT NOT NULL,
      problem_en TEXT NOT NULL,
      solution_es TEXT NOT NULL,
      solution_en TEXT NOT NULL,
      result_es TEXT NOT NULL,
      result_en TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_primary INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL,
      title_es TEXT NOT NULL,
      title_en TEXT NOT NULL,
      note_es TEXT NOT NULL,
      note_en TEXT NOT NULL,
      price_hint_es TEXT DEFAULT '',
      price_hint_en TEXT DEFAULT ''
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      billing_kind TEXT NOT NULL CHECK (billing_kind IN ('one_time', 'monthly')),
      is_popular INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1,
      name_es TEXT NOT NULL,
      name_en TEXT NOT NULL,
      desc_es TEXT NOT NULL,
      desc_en TEXT NOT NULL,
      price_cop INTEGER NOT NULL,
      price_usd INTEGER NOT NULL,
      period_es TEXT NOT NULL,
      period_en TEXT NOT NULL,
      features_es TEXT NOT NULL,
      features_en TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS availability_days (
      date TEXT PRIMARY KEY,
      status TEXT NOT NULL CHECK (status IN ('open', 'limited', 'booked')),
      modes TEXT NOT NULL DEFAULT 'in_person,video',
      slots TEXT NOT NULL DEFAULT '09:30,11:30,15:00,17:00',
      note_es TEXT DEFAULT '',
      note_en TEXT DEFAULT ''
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      access_token TEXT NOT NULL DEFAULT '',
      client_name TEXT NOT NULL,
      client_contact TEXT NOT NULL,
      service_interest TEXT NOT NULL,
      plan_name TEXT NOT NULL DEFAULT '',
      meeting_mode TEXT NOT NULL CHECK (meeting_mode IN ('in_person', 'video')),
      requested_date TEXT NOT NULL,
      requested_slot TEXT NOT NULL,
      budget_range TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      lang TEXT NOT NULL DEFAULT 'es',
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'completed', 'archived')),
      payment_confirmed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS booking_messages (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      sender TEXT NOT NULL CHECK (sender IN ('client', 'studio')),
      body TEXT NOT NULL,
      links_json TEXT NOT NULL DEFAULT '[]',
      read_by_studio INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS admin_credentials (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      iterations INTEGER NOT NULL DEFAULT 100000,
      session_version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS google_reviews (
      id TEXT PRIMARY KEY,
      review_key TEXT NOT NULL UNIQUE,
      author_name TEXT NOT NULL,
      author_photo TEXT NOT NULL DEFAULT '',
      author_url TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL DEFAULT 5,
      body TEXT NOT NULL,
      relative_time TEXT NOT NULL DEFAULT '',
      published_at TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'google_places' CHECK (source IN ('google_places', 'google_webhook', 'manual')),
      visible INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS studio_events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      start_iso TEXT NOT NULL,
      end_iso TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT 'orange',
      category TEXT NOT NULL DEFAULT 'Producción',
      tags_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
  ]);

  // Idempotent column upgrades if tables already existed from earlier builds
  const alterColumns = [
    "ALTER TABLE bookings ADD COLUMN access_token TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN plan_name TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN payment_confirmed INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE site_settings ADD COLUMN hero_video_url TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN cloudinary_cloud TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN cloudinary_preset TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN bunny_library_id TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN bunny_cdn_host TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN gcal_webhook_url TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN gcal_webhook_secret TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN google_place_id TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN google_places_api_key TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN google_review_url TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN google_reviews_webhook_secret TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE site_settings ADD COLUMN google_reviews_min INTEGER NOT NULL DEFAULT 10",
    "ALTER TABLE site_settings ADD COLUMN google_rating REAL NOT NULL DEFAULT 0",
    "ALTER TABLE site_settings ADD COLUMN google_rating_count INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE site_settings ADD COLUMN google_reviews_last_sync TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN gcal_event_id TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN gcal_sync_status TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE projects ADD COLUMN show_in_hero INTEGER NOT NULL DEFAULT 1",
    "ALTER TABLE projects ADD COLUMN show_in_carousel INTEGER NOT NULL DEFAULT 1",
    "ALTER TABLE projects ADD COLUMN show_in_marquee INTEGER NOT NULL DEFAULT 1",
    "ALTER TABLE projects ADD COLUMN video_aspect TEXT NOT NULL DEFAULT '16:9'",
    "ALTER TABLE projects ADD COLUMN gallery_images_json TEXT NOT NULL DEFAULT '[]'",
  ];
  for (const sql of alterColumns) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Column already exists
    }
  }

  const s = DEFAULT_SETTINGS;
  await db
    .prepare(
      `INSERT OR IGNORE INTO site_settings (
        id, brand_name, owner_name, whatsapp, whatsapp_display, email,
        city_es, city_en, instagram_url, behance_url,
        hero_greeting_es, hero_greeting_en, hero_name,
        hero_bio_es, hero_bio_en, hero_cta_es, hero_cta_en, hero_video_url,
        marquee_headline_es, marquee_headline_en,
        marquee_sub_es, marquee_sub_en,
        availability_note_es, availability_note_en
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      s.brand_name, s.owner_name, s.whatsapp, s.whatsapp_display, s.email,
      s.city_es, s.city_en, s.instagram_url, s.behance_url,
      s.hero_greeting_es, s.hero_greeting_en, s.hero_name,
      s.hero_bio_es, s.hero_bio_en, s.hero_cta_es, s.hero_cta_en, s.hero_video_url,
      s.marquee_headline_es, s.marquee_headline_en,
      s.marquee_sub_es, s.marquee_sub_en,
      s.availability_note_es, s.availability_note_en
    )
    .run();

  const projCount = await db.prepare("SELECT COUNT(*) as c FROM projects").first<{ c: number }>();
  if (!projCount || projCount.c === 0) {
    await db.batch(
      DEFAULT_PROJECTS.map((p) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO projects (
              id, slug, category, featured, published, sort_order,
              title_es, title_en, client_name, year,
              cover_image, cover_image_sm, video_url, live_url,
              problem_es, problem_en, solution_es, solution_en, result_es, result_en
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            p.id, p.slug, p.category, p.featured, p.published, p.sort_order,
            p.title_es, p.title_en, p.client_name, p.year,
            p.cover_image, p.cover_image_sm, p.video_url, p.live_url,
            p.problem_es, p.problem_en, p.solution_es, p.solution_en, p.result_es, p.result_en
          )
      )
    );
  }

  const srvCount = await db.prepare("SELECT COUNT(*) as c FROM services").first<{ c: number }>();
  if (!srvCount || srvCount.c === 0) {
    await db.batch(
      DEFAULT_SERVICES.map((sv) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO services (
              id, sort_order, is_primary, category, title_es, title_en, note_es, note_en, price_hint_es, price_hint_en
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            sv.id, sv.sort_order, sv.is_primary, sv.category,
            sv.title_es, sv.title_en, sv.note_es, sv.note_en,
            sv.price_hint_es, sv.price_hint_en
          )
      )
    );
  }

  const planCount = await db.prepare("SELECT COUNT(*) as c FROM plans").first<{ c: number }>();
  if (!planCount || planCount.c === 0) {
    await db.batch(
      DEFAULT_PLANS.map((pl) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO plans (
              id, sort_order, billing_kind, is_popular, published,
              name_es, name_en, desc_es, desc_en,
              price_cop, price_usd, period_es, period_en, features_es, features_en
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            pl.id, pl.sort_order, pl.billing_kind, pl.is_popular, pl.published,
            pl.name_es, pl.name_en, pl.desc_es, pl.desc_en,
            pl.price_cop, pl.price_usd, pl.period_es, pl.period_en,
            JSON.stringify(pl.features_es), JSON.stringify(pl.features_en)
          )
      )
    );
  }

  schemaBootstrapped = true;
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildPublicReviewsState(
  rows: GoogleReviewItem[],
  settings: SiteSettings
): ReviewsPublicState {
  const minReviews = Math.max(1, Math.round(Number(settings.google_reviews_min ?? 10) || 10));
  const eligible = rows.filter((r) => r.visible === 1 && r.body.trim().length > 0);
  const visibleCount = eligible.length;
  const enabled = visibleCount >= minReviews;

  const computedAvg =
    visibleCount > 0
      ? Math.round(
          (eligible.reduce((acc, r) => acc + Math.min(5, Math.max(1, Number(r.rating) || 5)), 0) /
            visibleCount) *
            10
        ) / 10
      : 0;
  const googleRating = Number(settings.google_rating || 0);
  const googleCount = Number(settings.google_rating_count || 0);

  return {
    enabled,
    min_reviews: minReviews,
    visible_count: visibleCount,
    total_count: Math.max(visibleCount, googleCount),
    average_rating: googleRating > 0 ? Math.round(googleRating * 10) / 10 : computedAvg,
    review_url: (settings.google_review_url || "").trim(),
    reviews: enabled ? shuffleArray(eligible).slice(0, 18) : [],
  };
}

export async function getPortfolioData(includeUnpublished = false): Promise<PortfolioPayload> {
  const db = getDB();
  const defaultAvail = buildDefaultAvailability();
  const emptyReviews = buildPublicReviewsState([], DEFAULT_SETTINGS);

  if (!db) {
    return {
      settings: DEFAULT_SETTINGS,
      projects: DEFAULT_PROJECTS,
      services: DEFAULT_SERVICES,
      plans: DEFAULT_PLANS,
      availability: defaultAvail,
      reviews: emptyReviews,
    };
  }

  try {
    await ensureSchema(db);
    const [settingsRow, projectsRes, servicesRes, plansRes, availRes, reviewsRes] = await Promise.all([
      db.prepare("SELECT * FROM site_settings WHERE id = 1").first<SiteSettings>(),
      db
        .prepare(
          includeUnpublished
            ? "SELECT * FROM projects ORDER BY sort_order ASC, created_at DESC"
            : "SELECT * FROM projects WHERE published = 1 ORDER BY sort_order ASC, created_at DESC"
        )
        .all<ProjectRow>(),
      db.prepare("SELECT * FROM services ORDER BY sort_order ASC").all<ServiceItem>(),
      db
        .prepare(
          includeUnpublished
            ? "SELECT * FROM plans ORDER BY sort_order ASC"
            : "SELECT * FROM plans WHERE published = 1 ORDER BY sort_order ASC"
        )
        .all<PlanRow>(),
      db.prepare("SELECT * FROM availability_days ORDER BY date ASC").all<AvailabilityDay>(),
      db
        .prepare(
          "SELECT * FROM google_reviews WHERE visible = 1 ORDER BY published_at DESC, created_at DESC LIMIT 200"
        )
        .all<GoogleReviewItem>(),
    ]);

    const availMap = new Map<string, AvailabilityDay>();
    for (const day of defaultAvail) availMap.set(day.date, day);
    for (const row of availRes.results ?? []) availMap.set(row.date, row);

    const mergedAvailability = Array.from(availMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    const mergedSettings: SiteSettings = settingsRow
      ? { ...DEFAULT_SETTINGS, ...settingsRow }
      : { ...DEFAULT_SETTINGS };

    const publicReviews = buildPublicReviewsState(reviewsRes.results ?? [], mergedSettings);

    if (!includeUnpublished) {
      // Never expose admin-only media uploader, API keys, or webhook secrets in public payloads
      delete mergedSettings.cloudinary_cloud;
      delete mergedSettings.cloudinary_preset;
      delete mergedSettings.bunny_library_id;
      delete mergedSettings.bunny_cdn_host;
      delete mergedSettings.gcal_webhook_url;
      delete mergedSettings.gcal_webhook_secret;
      delete mergedSettings.google_place_id;
      delete mergedSettings.google_places_api_key;
      delete mergedSettings.google_reviews_webhook_secret;
      delete mergedSettings.google_reviews_last_sync;
    }

    return {
      settings: mergedSettings,
      projects:
        projectsRes.results && projectsRes.results.length > 0
          ? projectsRes.results.map(rowToProject)
          : DEFAULT_PROJECTS,
      services:
        servicesRes.results && servicesRes.results.length > 0
          ? servicesRes.results
          : DEFAULT_SERVICES,
      plans:
        plansRes.results && plansRes.results.length > 0
          ? plansRes.results.map(rowToPlan)
          : DEFAULT_PLANS,
      availability: mergedAvailability,
      reviews: publicReviews,
    };
  } catch (err) {
    console.error(JSON.stringify({ event: "db_read_fallback", error: String(err) }));
    return {
      settings: DEFAULT_SETTINGS,
      projects: DEFAULT_PROJECTS,
      services: DEFAULT_SERVICES,
      plans: DEFAULT_PLANS,
      availability: defaultAvail,
      reviews: emptyReviews,
    };
  }
}

export async function updateSiteSettings(input: Partial<SiteSettings>): Promise<SiteSettings> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);

  const current = (await getPortfolioData(true)).settings;
  const next: SiteSettings = { ...current, ...input };

  await db
    .prepare(
      `UPDATE site_settings SET
        brand_name = ?, owner_name = ?, whatsapp = ?, whatsapp_display = ?,
        email = ?, city_es = ?, city_en = ?, instagram_url = ?, behance_url = ?,
        hero_greeting_es = ?, hero_greeting_en = ?, hero_name = ?,
        hero_bio_es = ?, hero_bio_en = ?, hero_cta_es = ?, hero_cta_en = ?, hero_video_url = ?,
        marquee_headline_es = ?, marquee_headline_en = ?,
        marquee_sub_es = ?, marquee_sub_en = ?,
        availability_note_es = ?, availability_note_en = ?,
        cloudinary_cloud = ?, cloudinary_preset = ?,
        bunny_library_id = ?, bunny_cdn_host = ?,
        gcal_webhook_url = ?, gcal_webhook_secret = ?,
        google_place_id = ?, google_places_api_key = ?,
        google_review_url = ?, google_reviews_webhook_secret = ?,
        google_reviews_min = ?,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`
    )
    .bind(
      next.brand_name,
      next.owner_name,
      next.whatsapp.replace(/[^\d]/g, ""),
      next.whatsapp_display,
      next.email,
      next.city_es,
      next.city_en,
      next.instagram_url,
      next.behance_url,
      next.hero_greeting_es,
      next.hero_greeting_en,
      next.hero_name,
      next.hero_bio_es,
      next.hero_bio_en,
      next.hero_cta_es,
      next.hero_cta_en,
      next.hero_video_url || "",
      next.marquee_headline_es,
      next.marquee_headline_en,
      next.marquee_sub_es,
      next.marquee_sub_en,
      next.availability_note_es,
      next.availability_note_en,
      (next.cloudinary_cloud || "").trim(),
      (next.cloudinary_preset || "").trim(),
      (next.bunny_library_id || "").trim(),
      (next.bunny_cdn_host || "").trim(),
      (next.gcal_webhook_url || "").trim(),
      (next.gcal_webhook_secret || "").trim(),
      (next.google_place_id || "").trim(),
      (next.google_places_api_key || "").trim(),
      (next.google_review_url || "").trim(),
      (next.google_reviews_webhook_secret || "").trim(),
      Math.max(1, Math.min(100, Math.round(Number(next.google_reviews_min ?? 10) || 10)))
    )
    .run();

  return next;
}

export async function upsertProject(input: Partial<ProjectItem>): Promise<ProjectItem> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);

  const id = input.id?.trim() || `proj-${crypto.randomUUID().slice(0, 8)}`;
  const rawSlug =
    input.slug?.trim() ||
    (input.title_es || "proyecto")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") ||
    id;

  const validCat: ProjectCategory =
    input.category === "web" ||
    input.category === "video" ||
    input.category === "identity" ||
    input.category === "packaging"
      ? input.category
      : "web";

  const cover = input.cover_image?.trim() || "/media/projects/web-showcase-1.webp";
  const coverSm = input.cover_image_sm?.trim() || cover;

  const galleryImages = Array.isArray(input.gallery_images)
    ? input.gallery_images.map((u) => String(u || "").trim()).filter(Boolean).slice(0, 16)
    : [];

  const item: ProjectItem = {
    id,
    slug: rawSlug,
    category: validCat,
    featured: input.featured ? 1 : 0,
    published: input.published === 0 ? 0 : 1,
    sort_order: Number(input.sort_order ?? 10) || 10,
    show_in_hero: input.show_in_hero === 0 ? 0 : 1,
    show_in_carousel: input.show_in_carousel === 0 ? 0 : 1,
    show_in_marquee: input.show_in_marquee === 0 ? 0 : 1,
    video_aspect: input.video_aspect === "9:16" ? "9:16" : "16:9",
    title_es: (input.title_es || "Nuevo Proyecto").trim(),
    title_en: (input.title_en || input.title_es || "New Project").trim(),
    client_name: (input.client_name || "Johelo Client").trim(),
    year: (input.year || String(new Date().getFullYear())).trim(),
    cover_image: cover,
    cover_image_sm: coverSm,
    gallery_images: galleryImages,
    video_url: (input.video_url || "").trim(),
    live_url: (input.live_url || "").trim(),
    problem_es: (input.problem_es || "").trim(),
    problem_en: (input.problem_en || input.problem_es || "").trim(),
    solution_es: (input.solution_es || "").trim(),
    solution_en: (input.solution_en || input.solution_es || "").trim(),
    result_es: (input.result_es || "").trim(),
    result_en: (input.result_en || input.result_es || "").trim(),
  };

  await db
    .prepare(
      `INSERT INTO projects (
        id, slug, category, featured, published, sort_order,
        show_in_hero, show_in_carousel, show_in_marquee, video_aspect,
        title_es, title_en, client_name, year,
        cover_image, cover_image_sm, gallery_images_json, video_url, live_url,
        problem_es, problem_en, solution_es, solution_en, result_es, result_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        slug = excluded.slug,
        category = excluded.category,
        featured = excluded.featured,
        published = excluded.published,
        sort_order = excluded.sort_order,
        show_in_hero = excluded.show_in_hero,
        show_in_carousel = excluded.show_in_carousel,
        show_in_marquee = excluded.show_in_marquee,
        video_aspect = excluded.video_aspect,
        title_es = excluded.title_es,
        title_en = excluded.title_en,
        client_name = excluded.client_name,
        year = excluded.year,
        cover_image = excluded.cover_image,
        cover_image_sm = excluded.cover_image_sm,
        gallery_images_json = CASE
          WHEN excluded.gallery_images_json != '[]' THEN excluded.gallery_images_json
          ELSE projects.gallery_images_json
        END,
        video_url = excluded.video_url,
        live_url = excluded.live_url,
        problem_es = excluded.problem_es,
        problem_en = excluded.problem_en,
        solution_es = excluded.solution_es,
        solution_en = excluded.solution_en,
        result_es = excluded.result_es,
        result_en = excluded.result_en`
    )
    .bind(
      item.id, item.slug, item.category, item.featured, item.published, item.sort_order,
      item.show_in_hero, item.show_in_carousel, item.show_in_marquee, item.video_aspect,
      item.title_es, item.title_en, item.client_name, item.year,
      item.cover_image, item.cover_image_sm, JSON.stringify(galleryImages), item.video_url, item.live_url,
      item.problem_es, item.problem_en, item.solution_es, item.solution_en, item.result_es, item.result_en
    )
    .run();

  return item;
}

export async function deleteProject(id: string): Promise<void> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);
  await db.prepare("DELETE FROM projects WHERE id = ?").bind(id).run();
}

export async function upsertPlan(input: Partial<PlanItem>): Promise<PlanItem> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);

  const id = input.id?.trim() || `plan-${crypto.randomUUID().slice(0, 8)}`;
  const billing_kind: PlanBillingKind = input.billing_kind === "monthly" ? "monthly" : "one_time";

  const item: PlanItem = {
    id,
    sort_order: Number(input.sort_order ?? 10) || 10,
    billing_kind,
    is_popular: input.is_popular ? 1 : 0,
    published: input.published === 0 ? 0 : 1,
    name_es: (input.name_es || "Nuevo Plan").trim(),
    name_en: (input.name_en || input.name_es || "New Plan").trim(),
    desc_es: (input.desc_es || "").trim(),
    desc_en: (input.desc_en || input.desc_es || "").trim(),
    price_cop: Math.max(0, Math.round(Number(input.price_cop ?? 700000))),
    price_usd: Math.max(0, Math.round(Number(input.price_usd ?? 200))),
    period_es: (input.period_es || (billing_kind === "monthly" ? "mes aprox." : "pago único aprox.")).trim(),
    period_en: (input.period_en || (billing_kind === "monthly" ? "approx. / month" : "approx. one-time")).trim(),
    features_es: Array.isArray(input.features_es) ? input.features_es.filter(Boolean) : [],
    features_en: Array.isArray(input.features_en) ? input.features_en.filter(Boolean) : [],
  };

  await db
    .prepare(
      `INSERT INTO plans (
        id, sort_order, billing_kind, is_popular, published,
        name_es, name_en, desc_es, desc_en,
        price_cop, price_usd, period_es, period_en, features_es, features_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        sort_order = excluded.sort_order,
        billing_kind = excluded.billing_kind,
        is_popular = excluded.is_popular,
        published = excluded.published,
        name_es = excluded.name_es,
        name_en = excluded.name_en,
        desc_es = excluded.desc_es,
        desc_en = excluded.desc_en,
        price_cop = excluded.price_cop,
        price_usd = excluded.price_usd,
        period_es = excluded.period_es,
        period_en = excluded.period_en,
        features_es = excluded.features_es,
        features_en = excluded.features_en`
    )
    .bind(
      item.id, item.sort_order, item.billing_kind, item.is_popular, item.published,
      item.name_es, item.name_en, item.desc_es, item.desc_en,
      item.price_cop, item.price_usd, item.period_es, item.period_en,
      JSON.stringify(item.features_es), JSON.stringify(item.features_en)
    )
    .run();

  return item;
}

export async function deletePlan(id: string): Promise<void> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);
  await db.prepare("DELETE FROM plans WHERE id = ?").bind(id).run();
}

export async function upsertService(input: Partial<ServiceItem>): Promise<ServiceItem> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);

  const id = input.id?.trim() || `srv-${crypto.randomUUID().slice(0, 8)}`;
  const validCat: ProjectCategory =
    input.category === "web" ||
    input.category === "video" ||
    input.category === "identity" ||
    input.category === "packaging"
      ? input.category
      : "web";

  const item: ServiceItem = {
    id,
    sort_order: Number(input.sort_order ?? 10) || 10,
    is_primary: input.is_primary ? 1 : 0,
    category: validCat,
    title_es: (input.title_es || "Servicio").trim(),
    title_en: (input.title_en || input.title_es || "Service").trim(),
    note_es: (input.note_es || "").trim(),
    note_en: (input.note_en || input.note_es || "").trim(),
    price_hint_es: (input.price_hint_es || "").trim(),
    price_hint_en: (input.price_hint_en || input.price_hint_es || "").trim(),
  };

  await db
    .prepare(
      `INSERT INTO services (
        id, sort_order, is_primary, category, title_es, title_en, note_es, note_en, price_hint_es, price_hint_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        sort_order = excluded.sort_order,
        is_primary = excluded.is_primary,
        category = excluded.category,
        title_es = excluded.title_es,
        title_en = excluded.title_en,
        note_es = excluded.note_es,
        note_en = excluded.note_en,
        price_hint_es = excluded.price_hint_es,
        price_hint_en = excluded.price_hint_en`
    )
    .bind(
      item.id, item.sort_order, item.is_primary, item.category,
      item.title_es, item.title_en, item.note_es, item.note_en,
      item.price_hint_es, item.price_hint_en
    )
    .run();

  return item;
}

export async function deleteService(id: string): Promise<void> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);
  await db.prepare("DELETE FROM services WHERE id = ?").bind(id).run();
}

export async function upsertAvailabilityDay(day: AvailabilityDay): Promise<AvailabilityDay> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);

  await db
    .prepare(
      `INSERT INTO availability_days (date, status, modes, slots, note_es, note_en)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET
         status = excluded.status,
         modes = excluded.modes,
         slots = excluded.slots,
         note_es = excluded.note_es,
         note_en = excluded.note_en`
    )
    .bind(day.date, day.status, day.modes, day.slots, day.note_es, day.note_en)
    .run();

  return day;
}

function generateAccessToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function createBooking(input: {
  client_name: string;
  client_contact: string;
  service_interest: string;
  plan_name?: string;
  meeting_mode: MeetingMode;
  requested_date: string;
  requested_slot: string;
  budget_range?: string;
  notes?: string;
  lang?: "es" | "en";
}): Promise<BookingItem> {
  const db = getDB();
  const id = `bk-${crypto.randomUUID().slice(0, 10)}`;
  const access_token = generateAccessToken();
  const now = new Date().toISOString();

  const item: BookingItem = {
    id,
    access_token,
    client_name: input.client_name.trim().slice(0, 120),
    client_contact: input.client_contact.trim().slice(0, 120),
    service_interest: input.service_interest.trim().slice(0, 120),
    plan_name: (input.plan_name || "").trim().slice(0, 120),
    meeting_mode: input.meeting_mode === "in_person" ? "in_person" : "video",
    requested_date: input.requested_date.trim().slice(0, 20),
    requested_slot: input.requested_slot.trim().slice(0, 20),
    budget_range: (input.budget_range || "").trim().slice(0, 80),
    notes: (input.notes || "").trim().slice(0, 800),
    lang: input.lang === "en" ? "en" : "es",
    status: "new",
    payment_confirmed: 0,
    created_at: now,
  };

  if (db) {
    await ensureSchema(db);
    await db
      .prepare(
        `INSERT INTO bookings (
          id, access_token, client_name, client_contact, service_interest, plan_name,
          meeting_mode, requested_date, requested_slot, budget_range, notes, lang, status, payment_confirmed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .bind(
        item.id,
        item.access_token,
        item.client_name,
        item.client_contact,
        item.service_interest,
        item.plan_name,
        item.meeting_mode,
        item.requested_date,
        item.requested_slot,
        item.budget_range,
        item.notes,
        item.lang,
        item.status
      )
      .run();

    // Seed welcome + initial client brief into the internal chat thread
    const welcomeText =
      item.lang === "en"
        ? `Hey ${item.client_name}! Your request for ${item.requested_date} at ${item.requested_slot} is saved. Drop reference links, videos, or extra details right here and I'll reply directly.`
        : `¡Hola ${item.client_name}! Tu cita para el ${item.requested_date} a las ${item.requested_slot} quedó registrada. Puedes dejar aquí enlaces de referencia, videos o detalles extra de tu idea y te respondo por este mismo medio.`;

    await addBookingMessage({
      booking_id: item.id,
      sender: "studio",
      body: welcomeText,
      links: [],
    });

    if (item.notes) {
      await addBookingMessage({
        booking_id: item.id,
        sender: "client",
        body: item.notes,
        links: [],
      });
    }
  }

  return item;
}

function constantTimeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function getBookingByIdAndToken(
  id: string,
  token: string
): Promise<BookingItem | null> {
  const db = getDB();
  if (!db || !id || !token) return null;
  await ensureSchema(db);
  const row = await db
    .prepare("SELECT * FROM bookings WHERE id = ?")
    .bind(id)
    .first<BookingItem>();
  if (!row || !row.access_token) return null;
  return constantTimeStringEqual(row.access_token, token) ? row : null;
}

export async function getBookingById(id: string): Promise<BookingItem | null> {
  const db = getDB();
  if (!db || !id) return null;
  await ensureSchema(db);
  const row = await db
    .prepare("SELECT * FROM bookings WHERE id = ?")
    .bind(id)
    .first<BookingItem>();
  return row ?? null;
}

export async function listBookings(): Promise<BookingItem[]> {
  const db = getDB();
  if (!db) return [];
  await ensureSchema(db);
  const res = await db
    .prepare(
      `SELECT b.*,
        (SELECT COUNT(*) FROM booking_messages m WHERE m.booking_id = b.id AND m.sender = 'client' AND m.read_by_studio = 0) AS unread_count
       FROM bookings b
       ORDER BY b.created_at DESC
       LIMIT 100`
    )
    .all<BookingItem>();
  return res.results ?? [];
}

export async function updateBooking(
  id: string,
  patch: {
    status?: BookingStatus;
    payment_confirmed?: number;
    requested_date?: string;
    requested_slot?: string;
  }
): Promise<void> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);

  const sets: string[] = [];
  const binds: (string | number)[] = [];

  if (patch.status !== undefined) {
    sets.push("status = ?");
    binds.push(patch.status);
  }
  if (patch.payment_confirmed !== undefined) {
    sets.push("payment_confirmed = ?");
    binds.push(patch.payment_confirmed ? 1 : 0);
  }
  if (patch.requested_date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(patch.requested_date)) {
    sets.push("requested_date = ?");
    binds.push(patch.requested_date);
  }
  if (patch.requested_slot !== undefined && /^\d{2}:\d{2}$/.test(patch.requested_slot)) {
    sets.push("requested_slot = ?");
    binds.push(patch.requested_slot);
  }

  if (!sets.length) return;
  binds.push(id);
  await db
    .prepare(`UPDATE bookings SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...binds)
    .run();
}

export async function listBookingMessages(bookingId: string): Promise<ChatMessageItem[]> {
  const db = getDB();
  if (!db) return [];
  await ensureSchema(db);
  const res = await db
    .prepare(
      "SELECT * FROM booking_messages WHERE booking_id = ? ORDER BY created_at ASC, rowid ASC LIMIT 200"
    )
    .bind(bookingId)
    .all<MessageRow>();
  return (res.results ?? []).map(rowToMessage);
}

export async function addBookingMessage(input: {
  booking_id: string;
  sender: "client" | "studio";
  body: string;
  links: LinkAttachment[];
}): Promise<ChatMessageItem> {
  const db = getDB();
  const id = `msg-${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();
  const readByStudio = input.sender === "studio" ? 1 : 0;

  const item: ChatMessageItem = {
    id,
    booking_id: input.booking_id,
    sender: input.sender,
    body: input.body.trim().slice(0, 2000),
    links: input.links,
    read_by_studio: readByStudio,
    created_at: now,
  };

  if (db) {
    await ensureSchema(db);
    await db
      .prepare(
        `INSERT INTO booking_messages (id, booking_id, sender, body, links_json, read_by_studio)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(
        item.id,
        item.booking_id,
        item.sender,
        item.body,
        JSON.stringify(item.links),
        item.read_by_studio
      )
      .run();
  }

  return item;
}

export async function markBookingMessagesRead(bookingId: string): Promise<void> {
  const db = getDB();
  if (!db) return;
  await ensureSchema(db);
  await db
    .prepare("UPDATE booking_messages SET read_by_studio = 1 WHERE booking_id = ? AND sender = 'client'")
    .bind(bookingId)
    .run();
}

export async function updateBookingCalendarSync(
  id: string,
  sync: { gcal_event_id?: string; gcal_sync_status: "" | "synced" | "skipped" | "error" }
): Promise<void> {
  const db = getDB();
  if (!db) return;
  await ensureSchema(db);
  await db
    .prepare("UPDATE bookings SET gcal_event_id = ?, gcal_sync_status = ? WHERE id = ?")
    .bind(sync.gcal_event_id ?? "", sync.gcal_sync_status, id)
    .run();
}

export async function deleteBooking(id: string): Promise<void> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);
  await db.batch([
    db.prepare("DELETE FROM booking_messages WHERE booking_id = ?").bind(id),
    db.prepare("DELETE FROM bookings WHERE id = ?").bind(id),
  ]);
}

export interface AdminCredentialsRow {
  password_hash: string;
  salt: string;
  iterations: number;
  session_version: number;
  updated_at: string;
}

export async function getAdminCredentials(): Promise<AdminCredentialsRow | null> {
  const db = getDB();
  if (!db) return null;
  await ensureSchema(db);
  const row = await db
    .prepare(
      "SELECT password_hash, salt, iterations, session_version, updated_at FROM admin_credentials WHERE id = 1"
    )
    .first<AdminCredentialsRow>();
  return row ?? null;
}

export async function saveAdminCredentials(input: {
  password_hash: string;
  salt: string;
  iterations: number;
}): Promise<number> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);
  const existing = await getAdminCredentials();
  const nextVersion = (existing?.session_version ?? 1) + 1;

  await db
    .prepare(
      `INSERT INTO admin_credentials (id, password_hash, salt, iterations, session_version, updated_at)
       VALUES (1, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(id) DO UPDATE SET
         password_hash = excluded.password_hash,
         salt = excluded.salt,
         iterations = excluded.iterations,
         session_version = excluded.session_version,
         updated_at = CURRENT_TIMESTAMP`
    )
    .bind(input.password_hash, input.salt, input.iterations, nextVersion)
    .run();

  return nextVersion;
}

// ---------- Google Business Reviews (Auto-Sync + Accumulator) ----------

function makeReviewKey(author: string, publishedAt: string, body: string): string {
  const norm = `${author}|${publishedAt}|${body.slice(0, 64)}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return norm.slice(0, 120) || `rev-${crypto.randomUUID().slice(0, 12)}`;
}

export async function getRawSettingsForServer(): Promise<SiteSettings> {
  const db = getDB();
  if (!db) return { ...DEFAULT_SETTINGS };
  try {
    await ensureSchema(db);
    const row = await db.prepare("SELECT * FROM site_settings WHERE id = 1").first<SiteSettings>();
    return row ? { ...DEFAULT_SETTINGS, ...row } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function listGoogleReviews(includeHidden = true): Promise<GoogleReviewItem[]> {
  const db = getDB();
  if (!db) return [];
  try {
    await ensureSchema(db);
    const res = await db
      .prepare(
        includeHidden
          ? "SELECT * FROM google_reviews ORDER BY published_at DESC, created_at DESC LIMIT 300"
          : "SELECT * FROM google_reviews WHERE visible = 1 ORDER BY published_at DESC, created_at DESC LIMIT 300"
      )
      .all<GoogleReviewItem>();
    return res.results ?? [];
  } catch (err) {
    console.error(JSON.stringify({ event: "list_google_reviews_error", error: String(err) }));
    return [];
  }
}

export async function upsertGoogleReview(input: {
  id?: string;
  review_key?: string;
  author_name: string;
  author_photo?: string;
  author_url?: string;
  rating?: number;
  body: string;
  relative_time?: string;
  published_at?: string;
  source?: ReviewSource;
  visible?: number;
}): Promise<GoogleReviewItem> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);

  const author_name = input.author_name.trim().slice(0, 90);
  const body = input.body.trim().slice(0, 1200);
  if (!author_name || !body) {
    throw new Error("El nombre del cliente y el comentario son obligatorios.");
  }

  const published_at = (input.published_at || new Date().toISOString()).trim().slice(0, 40);
  const review_key =
    (input.review_key || "").trim().slice(0, 160) ||
    makeReviewKey(author_name, published_at, body);
  const id = (input.id || "").trim() || `rev-${crypto.randomUUID().slice(0, 10)}`;
  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating ?? 5) || 5)));
  const source: ReviewSource =
    input.source === "google_webhook" || input.source === "manual"
      ? input.source
      : "google_places";
  const visible = input.visible === 0 ? 0 : 1;

  await db
    .prepare(
      `INSERT INTO google_reviews (
        id, review_key, author_name, author_photo, author_url,
        rating, body, relative_time, published_at, source, visible
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(review_key) DO UPDATE SET
        author_name = excluded.author_name,
        author_photo = CASE WHEN excluded.author_photo != '' THEN excluded.author_photo ELSE google_reviews.author_photo END,
        author_url = CASE WHEN excluded.author_url != '' THEN excluded.author_url ELSE google_reviews.author_url END,
        rating = excluded.rating,
        body = excluded.body,
        relative_time = CASE WHEN excluded.relative_time != '' THEN excluded.relative_time ELSE google_reviews.relative_time END,
        published_at = CASE WHEN excluded.published_at != '' THEN excluded.published_at ELSE google_reviews.published_at END`
    )
    .bind(
      id,
      review_key,
      author_name,
      (input.author_photo || "").trim().slice(0, 500),
      (input.author_url || "").trim().slice(0, 500),
      rating,
      body,
      (input.relative_time || "").trim().slice(0, 80),
      published_at,
      source,
      visible
    )
    .run();

  const saved = await db
    .prepare("SELECT * FROM google_reviews WHERE review_key = ?")
    .bind(review_key)
    .first<GoogleReviewItem>();

  return (
    saved ?? {
      id,
      review_key,
      author_name,
      author_photo: input.author_photo || "",
      author_url: input.author_url || "",
      rating,
      body,
      relative_time: input.relative_time || "",
      published_at,
      source,
      visible,
      created_at: new Date().toISOString(),
    }
  );
}

export async function setGoogleReviewVisibility(id: string, visible: boolean): Promise<void> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);
  await db
    .prepare("UPDATE google_reviews SET visible = ? WHERE id = ?")
    .bind(visible ? 1 : 0, id)
    .run();
}

export async function deleteGoogleReview(id: string): Promise<void> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);
  await db.prepare("DELETE FROM google_reviews WHERE id = ?").bind(id).run();
}

export async function updateGoogleReviewsMeta(meta: {
  google_rating?: number;
  google_rating_count?: number;
  google_review_url?: string;
  google_reviews_last_sync: string;
}): Promise<void> {
  const db = getDB();
  if (!db) return;
  await ensureSchema(db);
  await db
    .prepare(
      `UPDATE site_settings SET
        google_rating = CASE WHEN ? > 0 THEN ? ELSE google_rating END,
        google_rating_count = CASE WHEN ? > 0 THEN ? ELSE google_rating_count END,
        google_review_url = CASE WHEN google_review_url = '' AND ? != '' THEN ? ELSE google_review_url END,
        google_reviews_last_sync = ?
       WHERE id = 1`
    )
    .bind(
      meta.google_rating ?? 0,
      meta.google_rating ?? 0,
      meta.google_rating_count ?? 0,
      meta.google_rating_count ?? 0,
      (meta.google_review_url || "").trim(),
      (meta.google_review_url || "").trim(),
      meta.google_reviews_last_sync
    )
    .run();
}

// ---------- Studio Calendar Events (Admin Event Manager) ----------

interface StudioEventRow {
  id: string;
  title: string;
  description: string;
  start_iso: string;
  end_iso: string;
  color: string;
  category: string;
  tags_json: string;
  created_at: string;
}

export async function listStudioEvents(): Promise<StudioEventItem[]> {
  const db = getDB();
  if (!db) return [];
  try {
    await ensureSchema(db);
    const res = await db
      .prepare("SELECT * FROM studio_events ORDER BY start_iso ASC LIMIT 250")
      .all<StudioEventRow>();
    return (res.results ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      start_iso: row.start_iso,
      end_iso: row.end_iso,
      color: row.color || "orange",
      category: row.category || "Producción",
      tags: parseJsonArray<string>(row.tags_json, []),
      created_at: row.created_at,
    }));
  } catch (err) {
    console.error(JSON.stringify({ event: "list_studio_events_error", error: String(err) }));
    return [];
  }
}

export async function upsertStudioEvent(input: {
  id?: string;
  title: string;
  description?: string;
  start_iso: string;
  end_iso: string;
  color?: string;
  category?: string;
  tags?: string[];
}): Promise<StudioEventItem> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);

  const title = (input.title || "").trim().slice(0, 140);
  if (!title) throw new Error("Escribe un título para el evento.");
  const start_iso = (input.start_iso || "").trim().slice(0, 40);
  const end_iso = (input.end_iso || "").trim().slice(0, 40);
  if (!start_iso || !end_iso) throw new Error("Indica fecha y hora de inicio y fin.");

  const id = (input.id || "").trim() || `ev-${crypto.randomUUID().slice(0, 10)}`;
  const description = (input.description || "").trim().slice(0, 800);
  const color = (input.color || "orange").trim().slice(0, 24);
  const category = (input.category || "Producción").trim().slice(0, 60);
  const tags = Array.isArray(input.tags) ? input.tags.filter(Boolean).slice(0, 8) : [];

  await db
    .prepare(
      `INSERT INTO studio_events (id, title, description, start_iso, end_iso, color, category, tags_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         description = excluded.description,
         start_iso = excluded.start_iso,
         end_iso = excluded.end_iso,
         color = excluded.color,
         category = excluded.category,
         tags_json = excluded.tags_json`
    )
    .bind(id, title, description, start_iso, end_iso, color, category, JSON.stringify(tags))
    .run();

  return {
    id,
    title,
    description,
    start_iso,
    end_iso,
    color,
    category,
    tags,
    created_at: new Date().toISOString(),
  };
}

export async function deleteStudioEvent(id: string): Promise<void> {
  const db = getDB();
  if (!db) throw new Error("Base de datos D1 no disponible.");
  await ensureSchema(db);
  await db.prepare("DELETE FROM studio_events WHERE id = ?").bind(id).run();
}
