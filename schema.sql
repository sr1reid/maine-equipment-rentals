-- Maine Equipment Rentals — Cloudflare D1 / SQLite Schema

DROP TABLE IF EXISTS equipment;
CREATE TABLE equipment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  legacy_oid TEXT,
  title TEXT NOT NULL,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER,
  category TEXT NOT NULL,
  subcategory TEXT,
  vehicle_type TEXT NOT NULL,
  condition TEXT DEFAULT 'Rental',
  stock_number TEXT,
  location TEXT DEFAULT 'Manchester & Hermon, ME',
  daily_rate REAL,
  weekend_rate REAL,
  weekly_rate REAL,
  monthly_rate REAL,
  summary_specs TEXT,
  general_info TEXT,
  fuel_type TEXT,
  engine TEXT,
  horsepower TEXT,
  weight TEXT,
  lift_capacity TEXT,
  drive TEXT,
  transmission TEXT,
  displacement TEXT,
  image_url TEXT,
  is_new INTEGER DEFAULT 0,
  is_featured INTEGER DEFAULT 1,
  status TEXT DEFAULT 'Available',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_equipment_category ON equipment(category);
CREATE INDEX idx_equipment_make ON equipment(make);
CREATE INDEX idx_equipment_vehicle_type ON equipment(vehicle_type);
CREATE INDEX idx_equipment_location ON equipment(location);

DROP TABLE IF EXISTS leads;
CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_type TEXT NOT NULL, -- 'quote', 'availability', 'reservation', 'contact', 'careers', 'privacy'
  equipment_id INTEGER,
  equipment_title TEXT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  location_preference TEXT DEFAULT 'Manchester',
  start_date TEXT,
  end_date TEXT,
  delivery_option TEXT,
  license_number TEXT,
  license_state TEXT,
  license_expiration TEXT,
  birthday TEXT,
  career_interests TEXT,
  resume_filename TEXT,
  resume_data TEXT,
  comments TEXT,
  newsletter_opt_in INTEGER DEFAULT 0,
  referrer_source TEXT DEFAULT 'Direct',
  referrer_domain TEXT,
  utm_campaign TEXT,
  status TEXT DEFAULT 'New', -- 'New', 'Contacted', 'Quoted', 'Booked', 'Archived'
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_leads_type ON leads(lead_type);
CREATE INDEX idx_leads_status ON leads(status);
CREATE INDEX idx_leads_created_at ON leads(created_at);

DROP TABLE IF EXISTS site_settings;
CREATE TABLE site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

DROP TABLE IF EXISTS rate_limits;
CREATE TABLE rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  reset_at INTEGER NOT NULL
);

DROP TABLE IF EXISTS category_images;
CREATE TABLE category_images (
  category_id INTEGER PRIMARY KEY,
  content_type TEXT NOT NULL,
  image_data TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

DROP TABLE IF EXISTS equipment_photos;
CREATE TABLE equipment_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  equipment_id INTEGER NOT NULL,
  storage_type TEXT NOT NULL DEFAULT 'd1', -- 'r2', 'd1', or 'url'
  r2_key TEXT,
  url TEXT,
  content_type TEXT NOT NULL DEFAULT 'image/webp',
  image_data TEXT,
  caption TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary INTEGER NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  file_size INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_equipment_photos_eq ON equipment_photos(equipment_id, sort_order, id);

DROP TABLE IF EXISTS analytics_events;
CREATE TABLE analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  path TEXT,
  category TEXT,
  equipment_id INTEGER,
  equipment_title TEXT,
  label TEXT,
  referrer_source TEXT DEFAULT 'Direct',
  referrer_domain TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  device_type TEXT DEFAULT 'Desktop',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_analytics_created_at ON analytics_events(created_at);
CREATE INDEX idx_analytics_event_type ON analytics_events(event_type);
CREATE INDEX idx_analytics_session_id ON analytics_events(session_id);
CREATE INDEX idx_analytics_referrer_source ON analytics_events(referrer_source);

-- =========================================================
-- CRM & READ-ONLY EZRENTOUT SYNC TABLES
-- =========================================================

DROP TABLE IF EXISTS crm_accounts;
CREATE TABLE crm_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL DEFAULT 'manual',
  ezr_id TEXT UNIQUE,
  account_type TEXT NOT NULL DEFAULT 'Individual',
  name TEXT NOT NULL,
  company_name TEXT,
  parent_ezr_business_id TEXT,
  email TEXT,
  phone TEXT,
  city TEXT,
  state TEXT,
  address TEXT,
  industry TEXT,
  tax_exempt INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  assigned_rep TEXT,
  preferred_branch TEXT DEFAULT 'Manchester',
  tier TEXT DEFAULT 'Prospect',
  custom_tags TEXT DEFAULT '',
  lifetime_spend REAL DEFAULT 0,
  open_balance REAL DEFAULT 0,
  order_count INTEGER DEFAULT 0,
  active_order_count INTEGER DEFAULT 0,
  last_order_date TEXT,
  ezr_updated_at TEXT,
  raw_json TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_crm_accounts_type ON crm_accounts(account_type);
CREATE INDEX idx_crm_accounts_tier ON crm_accounts(tier);
CREATE INDEX idx_crm_accounts_email ON crm_accounts(email);
CREATE INDEX idx_crm_accounts_spend ON crm_accounts(lifetime_spend);

DROP TABLE IF EXISTS crm_orders;
CREATE TABLE crm_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ezr_order_id TEXT UNIQUE NOT NULL,
  order_number TEXT,
  account_ezr_id TEXT,
  customer_name TEXT,
  business_name TEXT,
  status TEXT NOT NULL DEFAULT 'Draft',
  start_date TEXT,
  due_date TEXT,
  return_date TEXT,
  total_amount REAL DEFAULT 0,
  paid_amount REAL DEFAULT 0,
  balance_due REAL DEFAULT 0,
  location_name TEXT,
  assigned_rep TEXT,
  item_count INTEGER DEFAULT 0,
  items_summary TEXT,
  description TEXT,
  raw_json TEXT,
  synced_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_crm_orders_account ON crm_orders(account_ezr_id);
CREATE INDEX idx_crm_orders_status ON crm_orders(status);
CREATE INDEX idx_crm_orders_start ON crm_orders(start_date);

DROP TABLE IF EXISTS crm_order_items;
CREATE TABLE crm_order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ezr_order_id TEXT NOT NULL,
  item_key TEXT NOT NULL,
  asset_sequence_num TEXT,
  ain TEXT,
  asset_name TEXT NOT NULL,
  unit_type TEXT NOT NULL DEFAULT 'Miscellaneous Items',
  item_kind TEXT NOT NULL DEFAULT 'fixed_asset',
  quantity REAL DEFAULT 1,
  price REAL DEFAULT 0,
  duration TEXT,
  rate_text TEXT,
  start_date TEXT,
  location_name TEXT,
  order_status TEXT,
  synced_at TEXT DEFAULT (datetime('now')),
  UNIQUE(ezr_order_id, item_key)
);

CREATE INDEX idx_crm_order_items_order ON crm_order_items(ezr_order_id);
CREATE INDEX idx_crm_order_items_unit_type ON crm_order_items(unit_type);
CREATE INDEX idx_crm_order_items_start ON crm_order_items(start_date);

DROP TABLE IF EXISTS crm_ezr_assets;
CREATE TABLE crm_ezr_assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ezr_asset_id TEXT UNIQUE NOT NULL,
  sequence_num TEXT,
  identifier TEXT,
  name TEXT NOT NULL,
  group_name TEXT,
  unit_type TEXT,
  location_name TEXT,
  ezr_status TEXT,
  mapped_status TEXT DEFAULT 'Available',
  in_maintenance INTEGER DEFAULT 0,
  maintenance_note TEXT,
  checked_out_to TEXT,
  matched_equipment_id INTEGER,
  synced_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_crm_ezr_assets_status ON crm_ezr_assets(mapped_status);
CREATE INDEX idx_crm_ezr_assets_eq ON crm_ezr_assets(matched_equipment_id);
CREATE INDEX idx_crm_ezr_assets_unit_type ON crm_ezr_assets(unit_type);

DROP TABLE IF EXISTS crm_ezr_refs;
CREATE TABLE crm_ezr_refs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref_type TEXT NOT NULL,
  ezr_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  role TEXT,
  city TEXT,
  is_active INTEGER DEFAULT 1,
  synced_at TEXT DEFAULT (datetime('now')),
  UNIQUE(ref_type, ezr_id)
);

DROP TABLE IF EXISTS crm_deals;
CREATE TABLE crm_deals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  account_id INTEGER,
  lead_id INTEGER,
  contact_name TEXT,
  company_name TEXT,
  email TEXT,
  phone TEXT,
  stage TEXT NOT NULL DEFAULT 'New Lead',
  estimated_value REAL DEFAULT 0,
  equipment_interest TEXT,
  branch TEXT DEFAULT 'Manchester',
  assigned_to TEXT,
  expected_close_date TEXT,
  source TEXT DEFAULT 'Website',
  notes TEXT,
  created_by TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_crm_deals_stage ON crm_deals(stage);
CREATE INDEX idx_crm_deals_account ON crm_deals(account_id);

DROP TABLE IF EXISTS crm_notes;
CREATE TABLE crm_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER,
  deal_id INTEGER,
  lead_id INTEGER,
  activity_type TEXT NOT NULL DEFAULT 'Note',
  body TEXT NOT NULL,
  author_email TEXT NOT NULL,
  author_name TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_crm_notes_account ON crm_notes(account_id);
CREATE INDEX idx_crm_notes_deal ON crm_notes(deal_id);

DROP TABLE IF EXISTS crm_tasks;
CREATE TABLE crm_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  account_id INTEGER,
  deal_id INTEGER,
  lead_id INTEGER,
  due_date TEXT,
  priority TEXT DEFAULT 'Normal',
  status TEXT DEFAULT 'Open',
  assigned_to TEXT,
  notes TEXT,
  created_by TEXT,
  completed_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_crm_tasks_status ON crm_tasks(status);
CREATE INDEX idx_crm_tasks_due ON crm_tasks(due_date);

DROP TABLE IF EXISTS crm_sync_logs;
CREATE TABLE crm_sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT DEFAULT (datetime('now')),
  finished_at TEXT,
  trigger_type TEXT DEFAULT 'manual',
  triggered_by TEXT,
  status TEXT NOT NULL DEFAULT 'running',
  businesses_count INTEGER DEFAULT 0,
  customers_count INTEGER DEFAULT 0,
  contacts_count INTEGER DEFAULT 0,
  orders_count INTEGER DEFAULT 0,
  assets_count INTEGER DEFAULT 0,
  locations_count INTEGER DEFAULT 0,
  members_count INTEGER DEFAULT 0,
  fleet_updated_count INTEGER DEFAULT 0,
  rate_limit_remaining TEXT,
  message TEXT
);




