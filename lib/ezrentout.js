/**
 * Maine Equipment Rentals — Strictly Read-Only EZRentOut API Client & CRM Sync Engine
 *
 * SECURITY GUARANTEES:
 * 1. STRICTLY READ-ONLY: Every outbound request to EZRentOut hardcodes HTTP `GET`.
 *    No POST, PATCH, PUT, or DELETE requests are ever sent to EZRentOut.
 * 2. CLOUDFLARE SECRETS ONLY: Reads `env.EZRENTOUT_SUBDOMAIN` and `env.EZRENTOUT_API_TOKEN`
 *    exclusively from Cloudflare Pages Secrets/Environment Variables. Tokens are never stored
 *    in D1, logged, or returned to any client.
 * 3. SSRF-SAFE: Subdomain is strictly validated to RFC-1123 hostname label characters before
 *    constructing `https://<subdomain>.ezrentout.com/...`.
 */

const EZR_TIMEOUT_MS = 12000;

export function getEzrConfig(env) {
  const rawSub = String(env.EZRENTOUT_SUBDOMAIN || '').trim().toLowerCase();
  // Allow user to paste either "myco" or "https://myco.ezrentout.com"
  const cleanedSub = rawSub
    .replace(/^https?:\/\//, '')
    .replace(/\.ezrentout\.com.*$/, '')
    .replace(/\/.*$/, '')
    .trim();
  const validSub = /^[a-z0-9][a-z0-9-]{0,62}$/.test(cleanedSub) ? cleanedSub : '';
  const token = String(env.EZRENTOUT_API_TOKEN || '').trim();

  return {
    configured: Boolean(validSub && token),
    hasSubdomain: Boolean(validSub),
    hasToken: Boolean(token),
    subdomain: validSub,
    subdomainInvalid: Boolean(rawSub && !validSub),
    token
  };
}

function cleanText(val, maxLen = 300) {
  if (val === undefined || val === null) return '';
  return String(val).replace(/\0/g, '').replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function parseMoney(val) {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const n = Number(String(val).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function normalizeIsoDate(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (!s) return '';
  // Already ISO YYYY-MM-DD...
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  // US format MM/DD/YYYY
  const usMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (usMatch) {
    return `${usMatch[3]}-${usMatch[1].padStart(2, '0')}-${usMatch[2].padStart(2, '0')}`;
  }
  const parsed = Date.parse(s);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10);
  }
  return s.slice(0, 24);
}

function normalizeOrderStatus(raw) {
  const s = String(raw || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (!s) return 'Draft';
  if (s.includes('rented') || s.includes('checked out') || s.includes('partial')) return 'Rented Out';
  if (s.includes('book') || s.includes('reserv')) return 'Booked';
  if (s.includes('complet') || s.includes('invoic') || s.includes('closed')) return 'Completed';
  if (s.includes('return') || s.includes('checked in')) return 'Returned';
  if (s.includes('cancel')) return 'Cancelled';
  if (s.includes('void')) return 'Void';
  if (s.includes('sold') || s.includes('sale')) return 'Sold';
  if (s.includes('draft') || s.includes('web') || s.includes('quote') || s.includes('pending')) return 'Draft';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function mapEzrAssetStatus(rawStatus, inMaintenance, checkedOut) {
  if (inMaintenance) return 'Maintenance';
  const s = String(rawStatus || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (s.includes('maint') || s.includes('service') || s.includes('repair')) return 'Maintenance';
  if (checkedOut || s.includes('rented') || s.includes('checked out') || s.includes('reserved')) return 'On Rent';
  if (s.includes('sold')) return 'Sold';
  if (s.includes('retir') || s.includes('unavail') || s.includes('lost') || s.includes('inact')) return 'Unavailable';
  return 'Available';
}

function extractEzrItems(payload, preferredKeys = []) {
  if (!payload) return [];
  let list = [];
  if (Array.isArray(payload)) {
    list = payload;
  } else if (typeof payload === 'object') {
    for (const k of preferredKeys) {
      if (Array.isArray(payload[k])) {
        list = payload[k];
        break;
      }
    }
    if (!list.length) {
      for (const val of Object.values(payload)) {
        if (Array.isArray(val)) {
          list = val;
          break;
        }
      }
    }
  }
  // Unwrap Rails-style nested objects like [{ business: { ... } }]
  return list
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const keys = Object.keys(item);
      if (keys.length === 1 && item[keys[0]] && typeof item[keys[0]] === 'object' && !Array.isArray(item[keys[0]])) {
        return item[keys[0]];
      }
      return item;
    });
}

function extractTotalPages(payload, itemCount) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return itemCount > 0 ? 1 : 0;
  }
  const tp = Number(
    payload.total_pages ??
      payload.totalPages ??
      payload.meta?.total_pages ??
      payload.pagination?.total_pages ??
      0
  );
  if (Number.isFinite(tp) && tp > 0) return tp;
  return itemCount > 0 ? 1 : 0;
}

/**
 * Strictly read-only GET call to EZRentOut REST API.
 */
export async function ezrentoutGet(env, pathWithQuery) {
  const cfg = getEzrConfig(env);
  if (!cfg.configured) {
    return {
      ok: false,
      status: 503,
      error: cfg.subdomainInvalid
        ? 'EZRENTOUT_SUBDOMAIN format is invalid. Enter just your EZRentOut subdomain (e.g. "maineequipmentrentals").'
        : 'EZRentOut API secrets (EZRENTOUT_SUBDOMAIN and EZRENTOUT_API_TOKEN) are not configured in Cloudflare Pages yet.'
    };
  }

  const normalizedPath = pathWithQuery.startsWith('/') ? pathWithQuery : `/${pathWithQuery}`;
  const url = `https://${cfg.subdomain}.ezrentout.com${normalizedPath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EZR_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        token: cfg.token,
        Accept: '*/*'
      },
      signal: controller.signal
    });

    const rateLimit = res.headers.get('X-Rate-Limit') || '';
    const rateRemaining = res.headers.get('X-Rate-Limit-Remaining') || '';
    const retryAfter = res.headers.get('Retry-After') || '';
    const text = await res.text();

    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (res.status === 429) {
      return {
        ok: false,
        status: 429,
        rateLimit,
        rateRemaining: rateRemaining || '0',
        retryAfter,
        error: `EZRentOut API rate limit reached. Retry after ${retryAfter || 'a few'} seconds.`
      };
    }

    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        status: res.status,
        rateLimit,
        rateRemaining,
        error: 'EZRentOut rejected the API token (HTTP ' + res.status + '). Verify EZRENTOUT_API_TOKEN and ensure API Access is enabled in EZRentOut Settings.'
      };
    }

    if (!res.ok) {
      const apiErr =
        (data && (data.error || data.message || (Array.isArray(data.errors) ? data.errors.join(', ') : data.errors))) ||
        '';
      const detail = apiErr ? `${apiErr} (HTTP ${res.status} on ${normalizedPath})` : `EZRentOut returned HTTP ${res.status} on ${normalizedPath}.`;
      return {
        ok: false,
        status: res.status,
        rateLimit,
        rateRemaining,
        error: detail
      };
    }

    return {
      ok: true,
      status: res.status,
      data,
      rateLimit,
      rateRemaining
    };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'Request to EZRentOut timed out. Check your EZRENTOUT_SUBDOMAIN.'
      : `Could not reach https://${cfg.subdomain}.ezrentout.com. Verify EZRENTOUT_SUBDOMAIN.`;
    return { ok: false, status: 502, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

export async function ensureCrmTables(db) {
  // Tables are created in D1 migration; lightweight safety check for sync_logs & core tables
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS crm_sync_logs (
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
      )
    `)
    .run();
}

export async function testEzrConnection(env) {
  const cfg = getEzrConfig(env);
  if (!cfg.configured) {
    return {
      ok: false,
      configured: false,
      hasSubdomain: cfg.hasSubdomain,
      hasToken: cfg.hasToken,
      subdomain: cfg.subdomain,
      error: 'Add EZRENTOUT_SUBDOMAIN and EZRENTOUT_API_TOKEN in Cloudflare Pages → Settings → Variables & Secrets.'
    };
  }

  // Probe core read-only GET endpoints in parallel
  const [custRes, ordRes, assetRes, locRes] = await Promise.all([
    ezrentoutGet(env, '/customers.api?page=1'),
    ezrentoutGet(env, '/baskets.api?page=1'),
    ezrentoutGet(env, '/assets.api?page=1'),
    ezrentoutGet(env, '/locations.api?status=active')
  ]);

  const primary = custRes.ok ? custRes : ordRes.ok ? ordRes : assetRes.ok ? assetRes : locRes;
  if (!primary.ok) {
    return {
      ok: false,
      configured: true,
      subdomain: cfg.subdomain,
      status: primary.status,
      rateLimit: primary.rateLimit || '',
      rateRemaining: primary.rateRemaining || '',
      error: primary.error
    };
  }

  const customersFound = custRes.ok ? extractEzrItems(custRes.data, ['customers', 'data']).length : 0;
  const ordersFound = ordRes.ok ? extractEzrItems(ordRes.data, ['baskets', 'orders', 'data']).length : 0;
  const assetsFound = assetRes.ok ? extractEzrItems(assetRes.data, ['assets', 'fixed_assets', 'data']).length : 0;
  const locationsFound = locRes.ok ? extractEzrItems(locRes.data, ['locations', 'data']).length : 0;

  return {
    ok: true,
    configured: true,
    subdomain: cfg.subdomain,
    readOnly: true,
    customersFound,
    ordersFound,
    assetsFound,
    locationsFound,
    summaryText: [
      custRes.ok ? `Customers (${customersFound}/pg)` : null,
      ordRes.ok ? `Orders (${ordersFound}/pg)` : null,
      assetRes.ok ? `Assets (${assetsFound}/pg)` : null,
      locRes.ok ? `Locations (${locationsFound})` : null
    ]
      .filter(Boolean)
      .join(', '),
    rateLimit: primary.rateLimit || '',
    rateRemaining: primary.rateRemaining || ''
  };
}

async function getRefMaps(db) {
  const { results } = await db.prepare('SELECT ref_type, ezr_id, name, email FROM crm_ezr_refs').all();
  const locations = new Map();
  const members = new Map();
  for (const r of results || []) {
    if (r.ref_type === 'location') locations.set(String(r.ezr_id), r.name);
    if (r.ref_type === 'member') members.set(String(r.ezr_id), r.name || r.email || '');
  }
  return { locations, members };
}

/**
 * Chunked, resumable read-only sync for one resource at a time.
 * Keeps each HTTP invocation safely within Cloudflare Pages subrequest & wall-clock limits.
 */
export async function syncEzrResourceChunk(db, env, adminUser, opts = {}) {
  const resource = String(opts.resource || '').toLowerCase();
  const startPage = Math.max(1, Number(opts.startPage) || 1);
  const maxPages = Math.min(6, Math.max(1, Number(opts.maxPages) || 4));
  const triggerType = opts.triggerType === 'auto_hourly' ? 'auto_hourly' : 'manual';
  const applyFleetStatus = opts.applyFleetStatus !== false;

  if (resource === 'finalize') {
    return finalizeCrmSync(db, adminUser, {
      triggerType,
      applyFleetStatus,
      rateLimitRemaining: cleanText(opts.rateLimitRemaining || '', 40),
      counts: opts.counts || {}
    });
  }

  const cfg = getEzrConfig(env);
  if (!cfg.configured) {
    return {
      ok: false,
      status: 503,
      error: 'EZRentOut secrets (EZRENTOUT_SUBDOMAIN and EZRENTOUT_API_TOKEN) are not set in Cloudflare Pages.'
    };
  }

  const endpointMap = {
    locations: {
      paths: ['/locations.api?status=active', '/locations.api?status=all', '/locations.api'],
      keys: ['locations', 'data'],
      optional: true,
      paginated: false
    },
    members: {
      paths: ['/members.api'],
      keys: ['members', 'users', 'data'],
      optional: true,
      paginated: true
    },
    businesses: {
      paths: ['/businesses.api?filter=all', '/businesses.api'],
      keys: ['businesses', 'data'],
      optional: true,
      paginated: true
    },
    contacts: {
      paths: ['/contacts.api?filter=all', '/contacts.api'],
      keys: ['contacts', 'business_contacts', 'data'],
      optional: true,
      paginated: true
    },
    customers: {
      paths: ['/customers.api'],
      keys: ['customers', 'data'],
      optional: false,
      paginated: true
    },
    orders: {
      paths: ['/baskets.api?filters%5Ball%5D=all', '/baskets.api'],
      keys: ['baskets', 'orders', 'data'],
      optional: true,
      paginated: true
    },
    assets: {
      paths: ['/assets.api'],
      keys: ['assets', 'fixed_assets', 'data'],
      optional: true,
      paginated: true
    },
    services: {
      paths: ['/services.api'],
      keys: ['services', 'service_records', 'assets', 'data'],
      optional: true,
      paginated: true
    }
  };

  const spec = endpointMap[resource];
  if (!spec) {
    return { ok: false, status: 400, error: `Unknown sync resource: ${resource}` };
  }

  const refs = resource === 'orders' || resource === 'assets' ? await getRefMaps(db) : { locations: new Map(), members: new Map() };

  let page = startPage;
  let totalPages = startPage;
  let syncedCount = 0;
  let rateLimit = '';
  let rateRemaining = '';
  let warning = '';
  let activePathIdx = 0;

  const buildPageUrl = (basePath, pageNum) => {
    if (!spec.paginated && pageNum === 1) return basePath;
    const sep = basePath.includes('?') ? '&' : '?';
    return `${basePath}${sep}page=${pageNum}`;
  };

  for (let i = 0; i < maxPages; i++) {
    let res = await ezrentoutGet(env, buildPageUrl(spec.paths[activePathIdx], page));
    while (
      !res.ok &&
      activePathIdx + 1 < spec.paths.length &&
      (res.status === 400 || res.status === 404 || res.status === 406 || res.status === 422)
    ) {
      activePathIdx += 1;
      res = await ezrentoutGet(env, buildPageUrl(spec.paths[activePathIdx], page));
    }

    if (!res.ok) {
      if (spec.optional && (res.status === 400 || res.status === 404 || res.status === 406 || res.status === 422)) {
        warning = `${resource} skipped (HTTP ${res.status}).`;
        return {
          ok: true,
          resource,
          syncedCount,
          startPage,
          nextPage: null,
          totalPages: page - 1,
          done: true,
          rateLimit,
          rateRemaining,
          warning
        };
      }
      return {
        ok: false,
        status: res.status || 502,
        resource,
        syncedCount,
        rateLimit: res.rateLimit || rateLimit,
        rateRemaining: res.rateRemaining || rateRemaining,
        error: res.error
      };
    }

    if (res.rateLimit) rateLimit = res.rateLimit;
    if (res.rateRemaining) rateRemaining = res.rateRemaining;

    const items = extractEzrItems(res.data, spec.keys);
    const detectedTotal = extractTotalPages(res.data, items.length);
    if (detectedTotal > totalPages) totalPages = detectedTotal;

    if (items.length === 0) {
      return {
        ok: true,
        resource,
        syncedCount,
        startPage,
        nextPage: null,
        totalPages: Math.max(page - 1, 1),
        done: true,
        rateLimit,
        rateRemaining
      };
    }

    if (resource === 'locations') {
      syncedCount += await upsertLocations(db, items);
    } else if (resource === 'members') {
      syncedCount += await upsertMembers(db, items);
    } else if (resource === 'businesses') {
      syncedCount += await upsertBusinesses(db, items);
    } else if (resource === 'contacts') {
      syncedCount += await upsertContacts(db, items);
    } else if (resource === 'customers') {
      syncedCount += await upsertCustomers(db, items);
    } else if (resource === 'orders') {
      syncedCount += await upsertOrders(db, items, refs);
    } else if (resource === 'assets') {
      syncedCount += await upsertAssets(db, items, refs);
    } else if (resource === 'services') {
      syncedCount += await applyServiceRecords(db, items);
    }

    // Stop when we reach the last page reported by EZRentOut
    if (page >= detectedTotal || items.length < 1) {
      return {
        ok: true,
        resource,
        syncedCount,
        startPage,
        nextPage: null,
        totalPages: detectedTotal,
        done: true,
        rateLimit,
        rateRemaining
      };
    }

    page += 1;
  }

  return {
    ok: true,
    resource,
    syncedCount,
    startPage,
    nextPage: page,
    totalPages,
    done: false,
    rateLimit,
    rateRemaining
  };
}

async function upsertLocations(db, items) {
  let count = 0;
  for (const item of items) {
    const ezrId = cleanText(item.id ?? item.sequence_num ?? item.location_id ?? '', 60);
    const name = cleanText(item.name || item.location_name || item.title || (ezrId ? `Location #${ezrId}` : ''), 160);
    if (!ezrId || !name) continue;
    await db
      .prepare(`
        INSERT INTO crm_ezr_refs (ref_type, ezr_id, name, city, is_active, synced_at)
        VALUES ('location', ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(ref_type, ezr_id) DO UPDATE SET
          name = excluded.name,
          city = excluded.city,
          is_active = excluded.is_active,
          synced_at = datetime('now')
      `)
      .bind(
        ezrId,
        name,
        cleanText(item.city || item.street_city || '', 80),
        item.active === false || item.status === 0 || item.status === 'inactive' ? 0 : 1
      )
      .run();
    count += 1;
  }
  return count;
}

async function upsertMembers(db, items) {
  let count = 0;
  for (const item of items) {
    const ezrId = cleanText(item.id ?? item.user_id ?? '', 60);
    const fullName = cleanText(
      item.full_name ||
        item.name ||
        `${item.first_name || ''} ${item.last_name || ''}`.trim() ||
        item.email ||
        '',
      160
    );
    if (!ezrId || !fullName) continue;
    await db
      .prepare(`
        INSERT INTO crm_ezr_refs (ref_type, ezr_id, name, email, role, is_active, synced_at)
        VALUES ('member', ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(ref_type, ezr_id) DO UPDATE SET
          name = excluded.name,
          email = excluded.email,
          role = excluded.role,
          is_active = excluded.is_active,
          synced_at = datetime('now')
      `)
      .bind(
        ezrId,
        fullName,
        cleanText(item.email || '', 200).toLowerCase(),
        cleanText(item.role || item.role_name || 'Staff', 60),
        item.active === false || item.status === 'inactive' ? 0 : 1
      )
      .run();
    count += 1;
  }
  return count;
}

async function upsertBusinesses(db, items) {
  let count = 0;
  for (const item of items) {
    const rawId = cleanText(item.id ?? item.sequence_num ?? item.business_id ?? '', 60);
    const name = cleanText(item.name || item.business_name || '', 180);
    if (!rawId || !name) continue;
    const ezrId = `biz:${rawId}`;
    const address = cleanText(
      [item.address || item.street1 || item.address_line_1, item.address_line_2 || item.street2]
        .filter(Boolean)
        .join(', '),
      240
    );
    const isActive = item.status === 0 || item.status === 'inactive' || item.active === false ? 0 : 1;
    const taxExempt = item.tax_free === true || item.tax_free === 'true' || item.collect_tax === false ? 1 : 0;

    await db
      .prepare(`
        INSERT INTO crm_accounts (
          source, ezr_id, account_type, name, company_name, email, phone,
          city, state, address, industry, tax_exempt, is_active, ezr_updated_at, raw_json, updated_at
        ) VALUES ('ezrentout_business', ?, 'Business', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(ezr_id) DO UPDATE SET
          name = excluded.name,
          company_name = excluded.company_name,
          email = excluded.email,
          phone = excluded.phone,
          city = excluded.city,
          state = excluded.state,
          address = excluded.address,
          industry = excluded.industry,
          tax_exempt = excluded.tax_exempt,
          is_active = excluded.is_active,
          ezr_updated_at = excluded.ezr_updated_at,
          raw_json = excluded.raw_json,
          updated_at = datetime('now')
      `)
      .bind(
        ezrId,
        name,
        name,
        cleanText(item.email || '', 200).toLowerCase(),
        cleanText(item.phone_number || item.phone || '', 60),
        cleanText(item.city || '', 80),
        cleanText(item.state || '', 40),
        address,
        cleanText(item.industry || item.category || '', 80),
        taxExempt,
        isActive,
        cleanText(item.updated_at || '', 40),
        JSON.stringify(item).slice(0, 4000)
      )
      .run();
    count += 1;
  }
  return count;
}

async function upsertContacts(db, items) {
  let count = 0;
  for (const item of items) {
    const rawId = cleanText(item.id ?? item.contact_id ?? '', 60);
    const fullName = cleanText(
      item.full_name || item.name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || item.email || '',
      180
    );
    if (!rawId || !fullName) continue;
    const ezrId = `contact:${rawId}`;
    const parentBizId = cleanText(
      item.business_id ||
        (Array.isArray(item.business_ids) ? item.business_ids[0] : '') ||
        (Array.isArray(item.businesses) && item.businesses[0] ? item.businesses[0].id : '') ||
        '',
      60
    );
    const companyName = cleanText(
      item.business_name ||
        (Array.isArray(item.businesses) && item.businesses[0] ? item.businesses[0].name : '') ||
        '',
      180
    );
    const isActive = item.active === false || item.status === 'inactive' || item.status === 0 ? 0 : 1;

    await db
      .prepare(`
        INSERT INTO crm_accounts (
          source, ezr_id, account_type, name, company_name, parent_ezr_business_id,
          email, phone, city, state, address, is_active, ezr_updated_at, raw_json, updated_at
        ) VALUES ('ezrentout_contact', ?, 'Contact', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(ezr_id) DO UPDATE SET
          name = excluded.name,
          company_name = excluded.company_name,
          parent_ezr_business_id = excluded.parent_ezr_business_id,
          email = excluded.email,
          phone = excluded.phone,
          city = excluded.city,
          state = excluded.state,
          address = excluded.address,
          is_active = excluded.is_active,
          ezr_updated_at = excluded.ezr_updated_at,
          raw_json = excluded.raw_json,
          updated_at = datetime('now')
      `)
      .bind(
        ezrId,
        fullName,
        companyName,
        parentBizId ? `biz:${parentBizId}` : null,
        cleanText(item.email || '', 200).toLowerCase(),
        cleanText(item.phone_number || item.phone || '', 60),
        cleanText(item.city || '', 80),
        cleanText(item.state || '', 40),
        cleanText(item.address || '', 240),
        isActive,
        cleanText(item.updated_at || '', 40),
        JSON.stringify(item).slice(0, 4000)
      )
      .run();
    count += 1;
  }
  return count;
}

async function upsertCustomers(db, items) {
  let count = 0;
  for (const item of items) {
    const rawId = cleanText(item.id ?? item.customer_id ?? '', 60);
    const fullName = cleanText(
      item.full_name || item.name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || item.email || '',
      180
    );
    if (!rawId || !fullName) continue;
    const ezrId = `cust:${rawId}`;
    const address = cleanText(
      [item.address || item.street1, item.address_line_2 || item.street2].filter(Boolean).join(', '),
      240
    );
    const isActive = item.active === false || item.status === 'inactive' || item.status === 0 ? 0 : 1;
    const taxExempt = item.collect_tax === false || item.tax_free === true ? 1 : 0;

    await db
      .prepare(`
        INSERT INTO crm_accounts (
          source, ezr_id, account_type, name, company_name, email, phone,
          city, state, address, tax_exempt, is_active, ezr_updated_at, raw_json, updated_at
        ) VALUES ('ezrentout_customer', ?, 'Individual', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(ezr_id) DO UPDATE SET
          name = excluded.name,
          company_name = excluded.company_name,
          email = excluded.email,
          phone = excluded.phone,
          city = excluded.city,
          state = excluded.state,
          address = excluded.address,
          tax_exempt = excluded.tax_exempt,
          is_active = excluded.is_active,
          ezr_updated_at = excluded.ezr_updated_at,
          raw_json = excluded.raw_json,
          updated_at = datetime('now')
      `)
      .bind(
        ezrId,
        fullName,
        cleanText(item.company || item.account_name || item.business_name || '', 180),
        cleanText(item.email || '', 200).toLowerCase(),
        cleanText(item.phone_number || item.phone || '', 60),
        cleanText(item.city || '', 80),
        cleanText(item.state || '', 40),
        address,
        taxExempt,
        isActive,
        cleanText(item.updated_at || '', 40),
        JSON.stringify(item).slice(0, 4000)
      )
      .run();
    count += 1;
  }
  return count;
}

async function upsertOrders(db, items, refs) {
  let count = 0;
  for (const item of items) {
    const rawId = cleanText(item.id ?? item.sequence_num ?? item.order_num ?? '', 60);
    if (!rawId) continue;

    const orderNumber = cleanText(
      item.sequence_num || item.order_num || item.identification_number || rawId,
      60
    );

    const bizId = cleanText(item.business_id ?? item.business?.id ?? '', 60);
    const custId = cleanText(item.customer_id ?? item.customer?.id ?? item.member_id ?? '', 60);
    const accountEzrId = bizId ? `biz:${bizId}` : custId ? `cust:${custId}` : null;

    const businessName = cleanText(item.business_name || item.business?.name || '', 180);
    const customerName = cleanText(
      item.customer_name ||
        item.customer?.full_name ||
        item.customer?.name ||
        `${item.customer?.first_name || ''} ${item.customer?.last_name || ''}`.trim() ||
        businessName ||
        'EZRentOut Customer',
      180
    );

    const status = normalizeOrderStatus(item.state || item.status || item.basket_state);
    const startDate = normalizeIsoDate(
      item.rented_out_on || item.expected_checkout_date || item.from || item.start_date || item.created_at
    );
    const dueDate = normalizeIsoDate(item.due_date || item.to || item.expected_return_date);
    const returnDate = normalizeIsoDate(item.returned_on || item.return_date || item.completed_on);

    const totalAmount = parseMoney(
      item.net_amount ??
        item.total_amount ??
        item.grand_total ??
        item.gross_amount ??
        item.total_price ??
        item.price ??
        0
    );
    const paidAmount = parseMoney(
      item.amount_paid ?? item.paid_amount ?? item.cash_paid ?? item.pre_paid_amount ?? 0
    );
    const explicitBal =
      item.amount_due !== undefined || item.balance_due !== undefined
        ? parseMoney(item.amount_due ?? item.balance_due)
        : Math.max(0, totalAmount - paidAmount);
    const balanceDue = status === 'Cancelled' || status === 'Void' ? 0 : Math.max(0, explicitBal);

    const locId = cleanText(item.location_id ?? item.pick_up_location_id ?? '', 60);
    const locationName = cleanText(
      item.location_name || item.location?.name || refs.locations.get(locId) || '',
      120
    );

    const repId = cleanText(item.assigned_to_id ?? item.owner_id ?? item.created_by_id ?? '', 60);
    const assignedRep = cleanText(
      item.assigned_to_name || item.assigned_to?.name || refs.members.get(repId) || '',
      120
    );

    const lineItems = Array.isArray(item.order_line_items)
      ? item.order_line_items
      : Array.isArray(item.line_items)
        ? item.line_items
        : Array.isArray(item.assets)
          ? item.assets
          : [];
    const itemCount = Number(item.items_count || item.line_items_count || lineItems.length || 0);
    const itemsSummary = cleanText(
      lineItems
        .slice(0, 5)
        .map((li) => li.name || li.asset_name || li.title || li.item_name)
        .filter(Boolean)
        .join(', '),
      300
    );

    await db
      .prepare(`
        INSERT INTO crm_orders (
          ezr_order_id, order_number, account_ezr_id, customer_name, business_name,
          status, start_date, due_date, return_date, total_amount, paid_amount, balance_due,
          location_name, assigned_rep, item_count, items_summary, description, raw_json, synced_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(ezr_order_id) DO UPDATE SET
          order_number = excluded.order_number,
          account_ezr_id = excluded.account_ezr_id,
          customer_name = excluded.customer_name,
          business_name = excluded.business_name,
          status = excluded.status,
          start_date = excluded.start_date,
          due_date = excluded.due_date,
          return_date = excluded.return_date,
          total_amount = excluded.total_amount,
          paid_amount = excluded.paid_amount,
          balance_due = excluded.balance_due,
          location_name = excluded.location_name,
          assigned_rep = excluded.assigned_rep,
          item_count = excluded.item_count,
          items_summary = excluded.items_summary,
          description = excluded.description,
          raw_json = excluded.raw_json,
          synced_at = datetime('now')
      `)
      .bind(
        rawId,
        orderNumber,
        accountEzrId,
        customerName,
        businessName,
        status,
        startDate,
        dueDate,
        returnDate,
        totalAmount,
        paidAmount,
        balanceDue,
        locationName,
        assignedRep,
        itemCount,
        itemsSummary,
        cleanText(item.description || item.invoice_heading || '', 400),
        JSON.stringify(item).slice(0, 4000)
      )
      .run();
    count += 1;
  }
  return count;
}

async function upsertAssets(db, items, refs) {
  let count = 0;
  for (const item of items) {
    const rawId = cleanText(item.id ?? item.sequence_num ?? '', 60);
    const name = cleanText(item.name || item.title || '', 200);
    if (!rawId || !name) continue;

    const seqNum = cleanText(item.sequence_num || rawId, 60);
    const identifier = cleanText(item.identifier || item.ain || item.serial_number || item.stock_number || '', 80);
    const groupName = cleanText(item.group_name || item.group?.name || item.subgroup_name || '', 120);
    const locId = cleanText(item.location_id ?? '', 60);
    const locName = cleanText(item.location_name || item.location?.name || refs.locations.get(locId) || '', 120);

    const rawStatus = cleanText(
      item.state || item.status || (item.in_maintenance ? 'In Maintenance' : item.checked_out ? 'Rented Out' : 'Available'),
      60
    );
    const inMaint = Boolean(
      item.in_maintenance ||
        item.in_service ||
        rawStatus.toLowerCase().includes('maint') ||
        rawStatus.toLowerCase().includes('service')
    );
    const checkedOut = Boolean(
      item.checked_out ||
        item.rented_out ||
        item.assigned_to_user_name ||
        item.checked_out_to ||
        rawStatus.toLowerCase().includes('rented') ||
        rawStatus.toLowerCase().includes('checked out')
    );
    const mappedStatus = mapEzrAssetStatus(rawStatus, inMaint, checkedOut);
    const checkedOutTo = cleanText(
      item.checked_out_to || item.assigned_to_user_name || item.customer_name || '',
      140
    );

    await db
      .prepare(`
        INSERT INTO crm_ezr_assets (
          ezr_asset_id, sequence_num, identifier, name, group_name, location_name,
          ezr_status, mapped_status, in_maintenance, checked_out_to, synced_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(ezr_asset_id) DO UPDATE SET
          sequence_num = excluded.sequence_num,
          identifier = excluded.identifier,
          name = excluded.name,
          group_name = excluded.group_name,
          location_name = excluded.location_name,
          ezr_status = excluded.ezr_status,
          mapped_status = excluded.mapped_status,
          in_maintenance = excluded.in_maintenance,
          checked_out_to = excluded.checked_out_to,
          synced_at = datetime('now')
      `)
      .bind(
        rawId,
        seqNum,
        identifier,
        name,
        groupName,
        locName,
        rawStatus,
        mappedStatus,
        inMaint ? 1 : 0,
        checkedOutTo
      )
      .run();
    count += 1;
  }
  return count;
}

async function applyServiceRecords(db, items) {
  let count = 0;
  for (const item of items) {
    const assetId = cleanText(item.asset_id ?? item.fixed_asset_id ?? item.sequence_num ?? item.id ?? '', 60);
    if (!assetId) continue;
    const state = String(item.state || item.status || '').toLowerCase();
    const isCompleted = state.includes('complet') || state.includes('closed') || state.includes('done');
    if (isCompleted) continue;

    const note = cleanText(item.service_type || item.description || item.title || 'Active EZRentOut service ticket', 240);
    await db
      .prepare(`
        UPDATE crm_ezr_assets
        SET in_maintenance = 1, mapped_status = 'Maintenance', maintenance_note = ?, synced_at = datetime('now')
        WHERE ezr_asset_id = ? OR sequence_num = ?
      `)
      .bind(note, assetId, assetId)
      .run();
    count += 1;
  }
  return count;
}

function normalizeMatchKey(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

async function finalizeCrmSync(db, adminUser, { triggerType, applyFleetStatus, rateLimitRemaining, counts }) {
  // 1. Recompute account lifetime metrics & health tiers from synced orders
  const [{ results: accounts }, { results: orders }] = await Promise.all([
    db.prepare('SELECT id, ezr_id, account_type, name, company_name, parent_ezr_business_id, assigned_rep, preferred_branch FROM crm_accounts').all(),
    db.prepare('SELECT * FROM crm_orders').all()
  ]);

  const statsByAccId = new Map();
  const accByEzrId = new Map();
  const accByNormName = new Map();

  for (const acc of accounts || []) {
    if (acc.ezr_id) accByEzrId.set(acc.ezr_id, acc);
    const nk = normalizeMatchKey(acc.name);
    if (nk && !accByNormName.has(nk)) accByNormName.set(nk, acc);
    statsByAccId.set(acc.id, {
      orderCount: 0,
      activeOrderCount: 0,
      lifetimeSpend: 0,
      openBalance: 0,
      lastOrderDate: '',
      assignedRep: acc.assigned_rep || '',
      preferredBranch: acc.preferred_branch || 'Manchester'
    });
  }

  for (const ord of orders || []) {
    if (ord.status === 'Cancelled' || ord.status === 'Void') continue;
    let targetAcc = ord.account_ezr_id ? accByEzrId.get(ord.account_ezr_id) : null;
    if (!targetAcc && ord.business_name) {
      targetAcc = accByNormName.get(normalizeMatchKey(ord.business_name));
    }
    if (!targetAcc && ord.customer_name) {
      targetAcc = accByNormName.get(normalizeMatchKey(ord.customer_name));
    }
    if (!targetAcc) continue;

    const st = statsByAccId.get(targetAcc.id);
    if (!st) continue;
    st.orderCount += 1;
    if (ord.status === 'Rented Out' || ord.status === 'Booked') {
      st.activeOrderCount += 1;
    }
    st.lifetimeSpend += Number(ord.total_amount) || 0;
    st.openBalance += Number(ord.balance_due) || 0;
    const d = ord.start_date || ord.due_date || '';
    if (d && (!st.lastOrderDate || d > st.lastOrderDate)) {
      st.lastOrderDate = d;
    }
    if (ord.assigned_rep) st.assignedRep = ord.assigned_rep;
    if (ord.location_name) {
      const ln = ord.location_name.toLowerCase();
      if (ln.includes('hermon')) st.preferredBranch = 'Hermon';
      else if (ln.includes('manchester')) st.preferredBranch = 'Manchester';
      else st.preferredBranch = ord.location_name;
    }
  }

  const nowMs = Date.now();
  for (const [accId, st] of statsByAccId.entries()) {
    let tier = 'Prospect';
    if (st.orderCount > 0) {
      const lastMs = st.lastOrderDate ? Date.parse(st.lastOrderDate) : NaN;
      const daysSince = Number.isFinite(lastMs) ? Math.max(0, (nowMs - lastMs) / 86400000) : 0;

      if (st.activeOrderCount > 0) {
        tier = st.lifetimeSpend >= 10000 || st.orderCount >= 10 ? 'VIP' : st.orderCount >= 2 ? 'Repeat' : 'Active';
      } else if (daysSince > 180) {
        tier = 'Dormant';
      } else if (daysSince > 90) {
        tier = 'At-Risk';
      } else if (st.lifetimeSpend >= 10000 || st.orderCount >= 10) {
        tier = 'VIP';
      } else if (st.orderCount >= 2) {
        tier = 'Repeat';
      } else {
        tier = 'Active';
      }
    }

    await db
      .prepare(`
        UPDATE crm_accounts
        SET order_count = ?, active_order_count = ?, lifetime_spend = ?, open_balance = ?,
            last_order_date = ?, assigned_rep = ?, preferred_branch = ?, tier = ?, updated_at = datetime('now')
        WHERE id = ?
      `)
      .bind(
        st.orderCount,
        st.activeOrderCount,
        Math.round(st.lifetimeSpend * 100) / 100,
        Math.round(st.openBalance * 100) / 100,
        st.lastOrderDate || null,
        st.assignedRep || null,
        st.preferredBranch || 'Manchester',
        tier,
        accId
      )
      .run();
  }

  // 2. Match EZRentOut assets to website equipment & optionally update live fleet status
  let fleetUpdatedCount = 0;
  const [{ results: ezrAssets }, { results: siteEquipment }] = await Promise.all([
    db.prepare('SELECT id, sequence_num, identifier, name, mapped_status FROM crm_ezr_assets').all(),
    db.prepare('SELECT id, stock_number, title, make, model, status FROM equipment').all()
  ]);

  const eqByStock = new Map();
  const eqByNormTitle = new Map();
  for (const eq of siteEquipment || []) {
    const sk = normalizeMatchKey(eq.stock_number);
    if (sk) eqByStock.set(sk, eq);
    const tk = normalizeMatchKey(eq.title);
    if (tk) eqByNormTitle.set(tk, eq);
  }

  for (const asset of ezrAssets || []) {
    let matched = null;
    const idKey = normalizeMatchKey(asset.identifier);
    const seqKey = normalizeMatchKey(asset.sequence_num);
    const nameKey = normalizeMatchKey(asset.name);

    if (idKey && eqByStock.has(idKey)) matched = eqByStock.get(idKey);
    else if (seqKey && eqByStock.has(seqKey)) matched = eqByStock.get(seqKey);
    else if (nameKey && eqByNormTitle.has(nameKey)) matched = eqByNormTitle.get(nameKey);

    if (matched) {
      await db
        .prepare('UPDATE crm_ezr_assets SET matched_equipment_id = ? WHERE id = ?')
        .bind(matched.id, asset.id)
        .run();

      if (applyFleetStatus && asset.mapped_status && matched.status !== asset.mapped_status) {
        await db
          .prepare("UPDATE equipment SET status = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(asset.mapped_status, matched.id)
          .run();
        fleetUpdatedCount += 1;
      }
    }
  }

  // 3. Record completed sync audit log & freshness timestamp
  const finishedAt = new Date().toISOString();
  await db
    .prepare(`
      INSERT INTO crm_sync_logs (
        started_at, finished_at, trigger_type, triggered_by, status,
        businesses_count, customers_count, contacts_count, orders_count,
        assets_count, locations_count, members_count, fleet_updated_count,
        rate_limit_remaining, message
      ) VALUES (datetime('now'), ?, ?, ?, 'success', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .bind(
      finishedAt,
      triggerType,
      adminUser?.email || 'system',
      Number(counts.businesses) || 0,
      Number(counts.customers) || 0,
      Number(counts.contacts) || 0,
      Number(counts.orders) || 0,
      Number(counts.assets) || 0,
      Number(counts.locations) || 0,
      Number(counts.members) || 0,
      fleetUpdatedCount,
      rateLimitRemaining || '',
      `Synced read-only from EZRentOut. Updated ${fleetUpdatedCount} matched fleet unit status(es).`
    )
    .run();

  await db
    .prepare(`
      INSERT INTO site_settings (key, value, updated_at)
      VALUES ('crm_last_sync_at', ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
    `)
    .bind(finishedAt)
    .run();

  return {
    ok: true,
    resource: 'finalize',
    done: true,
    finishedAt,
    fleetUpdatedCount
  };
}

/**
 * Builds EZRentOut-powered CRM & Revenue Analytics payload for the Analytics tab & Sankey diagrams.
 */
export async function buildCrmAnalyticsPayload(db) {
  try {
    const [{ results: accounts }, { results: orders }, { results: assets }] = await Promise.all([
      db.prepare('SELECT id, ezr_id, account_type, name, preferred_branch, assigned_rep, tier, lifetime_spend, open_balance, order_count, active_order_count, last_order_date FROM crm_accounts').all(),
      db.prepare('SELECT ezr_order_id, order_number, account_ezr_id, customer_name, business_name, status, start_date, total_amount, paid_amount, balance_due, location_name, assigned_rep FROM crm_orders').all(),
      db.prepare('SELECT mapped_status, in_maintenance, matched_equipment_id FROM crm_ezr_assets').all()
    ]);

    const accList = accounts || [];
    const ordList = orders || [];
    const assetList = assets || [];

    const accByEzr = new Map();
    for (const a of accList) {
      if (a.ezr_id) accByEzr.set(a.ezr_id, a);
    }

    const validOrders = ordList.filter((o) => o.status !== 'Cancelled' && o.status !== 'Void');
    const totalRevenue = validOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const activeOrders = validOrders.filter((o) => o.status === 'Rented Out' || o.status === 'Booked');
    const activeRevenue = activeOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const openBalance = validOrders.reduce((s, o) => s + (Number(o.balance_due) || 0), 0);

    const b2bCount = accList.filter((a) => a.account_type === 'Business').length;
    const indivCount = accList.filter((a) => a.account_type === 'Individual').length;
    const repeatCount = accList.filter((a) => (a.order_count || 0) >= 2).length;
    const rentedCustomers = accList.filter((a) => (a.order_count || 0) >= 1).length;
    const atRiskOrDormant = accList.filter((a) => a.tier === 'At-Risk' || a.tier === 'Dormant').length;

    // Build 3-stage EZRentOut Revenue & Retention Sankey links:
    // Col 0: Account Segment (B2B Business vs Individual, or Branch)
    // Col 1: Customer Health Tier (VIP / Repeat / Active / At-Risk / Dormant / Prospect)
    // Col 2: Order Status (Completed / Rented Out / Booked / Returned / Draft)
    const revFlow01 = new Map();
    const revFlow12 = new Map();
    const cntFlow01 = new Map();
    const cntFlow12 = new Map();

    const bump = (map, a, b, val) => {
      if (val <= 0) return;
      const k = `${a}|||${b}`;
      map.set(k, (map.get(k) || 0) + val);
    };

    for (const o of validOrders) {
      const acc = o.account_ezr_id ? accByEzr.get(o.account_ezr_id) : null;
      const leftBucket = o.business_name || acc?.account_type === 'Business' ? 'B2B Contractors' : 'Individual Renters';
      const tierBucket = acc?.tier || 'Active';
      const statusBucket = o.status || 'Draft';
      const amt = Math.max(0, Number(o.total_amount) || 0);

      bump(cntFlow01, leftBucket, tierBucket, 1);
      bump(cntFlow12, tierBucket, statusBucket, 1);
      if (amt > 0) {
        bump(revFlow01, leftBucket, tierBucket, amt);
        bump(revFlow12, tierBucket, statusBucket, amt);
      }
    }

    const toLinks = (map, p1, p2) =>
      Array.from(map.entries()).map(([k, value]) => {
        const [a, b] = k.split('|||');
        return { source: `${p1}:${a}`, target: `${p2}:${b}`, sourceLabel: a, targetLabel: b, value };
      });

    // Monthly revenue trend (last 12 months with data)
    const monthlyMap = new Map();
    for (const o of validOrders) {
      const ym = String(o.start_date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ym)) continue;
      const prev = monthlyMap.get(ym) || { month: ym, revenue: 0, orders: 0 };
      prev.revenue += Number(o.total_amount) || 0;
      prev.orders += 1;
      monthlyMap.set(ym, prev);
    }

    const topAccounts = [...accList]
      .filter((a) => (Number(a.lifetime_spend) || 0) > 0 || (a.order_count || 0) > 0)
      .sort((a, b) => (Number(b.lifetime_spend) || 0) - (Number(a.lifetime_spend) || 0))
      .slice(0, 10)
      .map((a) => ({
        id: a.id,
        name: a.name,
        account_type: a.account_type,
        tier: a.tier,
        order_count: a.order_count || 0,
        lifetime_spend: Number(a.lifetime_spend) || 0,
        open_balance: Number(a.open_balance) || 0
      }));

    return {
      hasData: validOrders.length > 0 || accList.length > 0,
      summary: {
        totalAccounts: accList.length,
        b2bCount,
        indivCount,
        totalOrders: validOrders.length,
        activeOrders: activeOrders.length,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        activeRevenue: Math.round(activeRevenue * 100) / 100,
        openBalance: Math.round(openBalance * 100) / 100,
        repeatRatePct: rentedCustomers ? Math.round((repeatCount / rentedCustomers) * 100) : 0,
        atRiskOrDormant,
        syncedAssets: assetList.length,
        assetsOnRent: assetList.filter((a) => a.mapped_status === 'On Rent').length,
        assetsMaintenance: assetList.filter((a) => a.mapped_status === 'Maintenance' || a.in_maintenance === 1).length,
        assetsMatched: assetList.filter((a) => a.matched_equipment_id).length
      },
      revenueSankey: {
        revenueLinks: [...toLinks(revFlow01, 'seg', 'tier'), ...toLinks(revFlow12, 'tier', 'ord')],
        orderLinks: [...toLinks(cntFlow01, 'seg', 'tier'), ...toLinks(cntFlow12, 'tier', 'ord')]
      },
      monthlyRevenue: Array.from(monthlyMap.values())
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-12),
      topAccounts
    };
  } catch {
    return { hasData: false, summary: null, revenueSankey: { revenueLinks: [], orderLinks: [] }, monthlyRevenue: [], topAccounts: [] };
  }
}
