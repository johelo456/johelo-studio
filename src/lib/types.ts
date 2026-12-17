export type Lang = "es" | "en";

export type ProjectCategory = "web" | "video" | "identity" | "packaging";

export interface SiteSettings {
  brand_name: string;
  owner_name: string;
  whatsapp: string;
  whatsapp_display: string;
  email: string;
  city_es: string;
  city_en: string;
  instagram_url: string;
  behance_url: string;
  hero_greeting_es: string;
  hero_greeting_en: string;
  hero_name: string;
  hero_bio_es: string;
  hero_bio_en: string;
  hero_cta_es: string;
  hero_cta_en: string;
  hero_video_url: string;
  marquee_headline_es: string;
  marquee_headline_en: string;
  marquee_sub_es: string;
  marquee_sub_en: string;
  availability_note_es: string;
  availability_note_en: string;
  cloudinary_cloud?: string;
  cloudinary_preset?: string;
  bunny_library_id?: string;
  bunny_cdn_host?: string;
  gcal_webhook_url?: string;
  gcal_webhook_secret?: string;
  google_place_id?: string;
  google_places_api_key?: string;
  google_review_url?: string;
  google_reviews_webhook_secret?: string;
  google_reviews_min?: number;
  google_rating?: number;
  google_rating_count?: number;
  google_reviews_last_sync?: string;
}

export type VideoAspect = "16:9" | "9:16";

export interface ProjectItem {
  id: string;
  slug: string;
  category: ProjectCategory;
  featured: number;
  published: number;
  sort_order: number;
  show_in_hero?: number;
  show_in_carousel?: number;
  show_in_marquee?: number;
  video_aspect?: VideoAspect;
  title_es: string;
  title_en: string;
  client_name: string;
  year: string;
  cover_image: string;
  cover_image_sm: string;
  gallery_images?: string[];
  video_url: string;
  live_url: string;
  problem_es: string;
  problem_en: string;
  solution_es: string;
  solution_en: string;
  result_es: string;
  result_en: string;
}

export interface ServiceItem {
  id: string;
  sort_order: number;
  is_primary: number;
  category: ProjectCategory;
  title_es: string;
  title_en: string;
  note_es: string;
  note_en: string;
  price_hint_es: string;
  price_hint_en: string;
}

export type PlanBillingKind = "one_time" | "monthly";

export interface PlanItem {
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
  features_es: string[];
  features_en: string[];
}

export type AvailabilityStatus = "open" | "limited" | "booked";
export type MeetingMode = "in_person" | "video";

export interface AvailabilityDay {
  date: string; // YYYY-MM-DD
  status: AvailabilityStatus;
  modes: string;
  slots: string;
  note_es: string;
  note_en: string;
}

export type BookingStatus = "new" | "confirmed" | "completed" | "archived";

export interface BookingItem {
  id: string;
  access_token: string;
  client_name: string;
  client_contact: string;
  service_interest: string;
  plan_name: string;
  meeting_mode: MeetingMode;
  requested_date: string;
  requested_slot: string;
  budget_range: string;
  notes: string;
  lang: Lang;
  status: BookingStatus;
  payment_confirmed: number; // 0 = internal chat only, 1 = unlocks direct WhatsApp
  gcal_event_id?: string;
  gcal_sync_status?: "" | "synced" | "skipped" | "error";
  unread_count?: number;
  created_at: string;
}

export interface LinkAttachment {
  url: string;
  kind: "youtube" | "vimeo" | "image" | "video" | "website";
  title?: string;
  description?: string;
  image?: string;
  embedUrl?: string;
  domain?: string;
}

export interface ChatMessageItem {
  id: string;
  booking_id: string;
  sender: "client" | "studio";
  body: string;
  links: LinkAttachment[];
  read_by_studio: number;
  created_at: string;
}

export type ReviewSource = "google_places" | "google_webhook" | "manual";

export interface GoogleReviewItem {
  id: string;
  review_key: string;
  author_name: string;
  author_photo: string;
  author_url: string;
  rating: number;
  body: string;
  relative_time: string;
  published_at: string;
  source: ReviewSource;
  visible: number;
  created_at: string;
}

export interface ReviewsPublicState {
  enabled: boolean;
  min_reviews: number;
  visible_count: number;
  total_count: number;
  average_rating: number;
  review_url: string;
  reviews: GoogleReviewItem[];
}

export interface StudioEventItem {
  id: string;
  title: string;
  description: string;
  start_iso: string; // ISO string
  end_iso: string;   // ISO string
  color: string;     // orange | green | blue | purple | red | gold
  category: string;
  tags: string[];
  created_at: string;
}

export interface PortfolioPayload {
  settings: SiteSettings;
  projects: ProjectItem[];
  services: ServiceItem[];
  plans: PlanItem[];
  availability: AvailabilityDay[];
  reviews?: ReviewsPublicState;
}
