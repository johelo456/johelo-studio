-- Johelo Studio v2 — Plans, Deposit Gate & Internal Client Chat

CREATE TABLE IF NOT EXISTS plans (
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
  features_es TEXT NOT NULL, -- JSON string array
  features_en TEXT NOT NULL  -- JSON string array
);

CREATE TABLE IF NOT EXISTS booking_messages (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  sender TEXT NOT NULL CHECK (sender IN ('client', 'studio')),
  body TEXT NOT NULL,
  links_json TEXT NOT NULL DEFAULT '[]',
  read_by_studio INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_booking_messages_booking ON booking_messages(booking_id, created_at);

-- Seed real plans calibrated from Eduardo & Zuri quote (editable in /admin)
INSERT OR IGNORE INTO plans (
  id, sort_order, billing_kind, is_popular, published,
  name_es, name_en, desc_es, desc_en,
  price_cop, price_usd, period_es, period_en, features_es, features_en
) VALUES
(
  'plan-base-marca', 1, 'one_time', 0, 1,
  'Base de Marca', 'Brand Foundation',
  'Identidad 100% artesanal para salir profesional sin gastar de más.',
  '100% human-crafted identity to launch looking established.',
  700000, 200, 'pago único aprox.', 'approx. one-time',
  '["Logotipo original en vectores","Sello gráfico para cajas y tarjetas","Paleta de color y tipografía","Apertura limpia de tus 4 redes"]',
  '["Original vector logo mark","Stamp asset for boxes & print","Color & type system","Clean setup of 4 social profiles"]'
),
(
  'plan-web-impulso', 2, 'one_time', 1, 1,
  'Web de Ventas', 'Conversion Website',
  'Sitio ultrarrápido pensado para celular, pauta y agenda directa.',
  'Blazing-fast mobile-first site engineered for ads and bookings.',
  1590000, 450, 'pago único aprox.', 'approx. one-time',
  '["Carga instantánea en cualquier celular","Diseño y catálogo autoadministrable","Agenda y captación de clientes integrada","Optimizada para recibir pauta sin fugas","Soporte directo conmigo"]',
  '["Instant load on every smartphone","Self-editable catalog & admin panel","Integrated client booking & chat","Built for paid ad traffic","Direct 1-on-1 support"]'
),
(
  'plan-web-inicio', 3, 'one_time', 0, 1,
  'Landing Arranque', 'Starter Landing',
  'Ideal para validar un producto o servicio rápido con inversión inteligente.',
  'Smart entry investment to validate one product or service fast.',
  990000, 280, 'pago único aprox.', 'approx. one-time',
  '["1 a 3 páginas enfocadas en vender","Adaptada a celular y escritorio","Botón de agenda y cotización","Entrega ágil lista para pautar"]',
  '["1 to 3 conversion-focused pages","Tailored for mobile & desktop","Booking & quote capture flow","Fast launch ready for ads"]'
),
(
  'plan-video-arranque', 4, 'monthly', 0, 1,
  'Videos Arranque', 'Starter Reels Pack',
  'Ritmo constante en tus redes sin tener cara de comercial genérico.',
  'Consistent scroll-stopping video presence across 4 channels.',
  950000, 270, 'mes aprox.', 'approx. / month',
  '["8 videos editados en DaVinci Resolve","Adaptados a IG, FB, TikTok y YouTube","Diseño sonoro, ritmo y subtítulos","1 jornada de apoyo / dirección mensual"]',
  '["8 DaVinci Resolve commercial edits","Formatted for IG, FB, TikTok & YouTube","Sound design, pacing & captions","Monthly creative direction session"]'
),
(
  'plan-video-crecimiento', 5, 'monthly', 1, 1,
  'Videos Crecimiento', 'Growth Video Engine',
  'Más volumen y velocidad para marcas listas para escalar ventas.',
  'Higher output and testing speed for brands ready to scale.',
  1350000, 385, 'mes aprox.', 'approx. / month',
  '["12 videos editados al mes (48 publicaciones)","Ganchos pensados para pauta y retención","Colorimetría y audio multicapa profesional","Revisión de métricas para enfocar el mes"]',
  '["12 edits per month (48 cross-posts)","Ad-ready hooks for higher watch time","Pro color grade & layered audio","Monthly performance review"]'
),
(
  'plan-marca-total', 6, 'monthly', 0, 1,
  'Partner Creativo', 'Creative Partner',
  'Tu departamento creativo sin pagar nómina ni agencia inflada.',
  'Your full creative partner without agency overhead.',
  2100000, 595, 'mes aprox.', 'approx. / month',
  '["12 videos + piezas gráficas y empaques","Actualizaciones continuas de tu web","Creativos mensuales para anuncios","Prioridad directa en agenda y entregas"]',
  '["12 videos + brand & print graphics","Ongoing website updates & tweaks","Monthly paid-ad creative variants","Priority turnaround & direct line"]'
);
