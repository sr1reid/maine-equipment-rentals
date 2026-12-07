/**
 * Maine Equipment Rentals — Strictly Read-Only EZRentOut API Client, Sync & Analytics Engine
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
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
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

function normalizeOrderStatus(raw, fallbackState) {
  const numMap = {
    '0': 'Draft',
    '1': 'Rented Out',
    '2': 'Booked',
    '3': 'Returned',
    '4': 'Completed',
    '5': 'Cancelled',
    '6': 'Void'
  };

  const tryStr = (val) => {
    if (val === undefined || val === null || val === '') return '';
    const s = String(val).trim().toLowerCase().replace(/[_-]+/g, ' ');
    if (!s) return '';
    if (numMap[s]) return numMap[s];
    if (s.includes('rented') || s.includes('checked out') || s.includes('partial')) return 'Rented Out';
    if (s.includes('book') || s.includes('reserv')) return 'Booked';
    if (s.includes('complet') || s.includes('invoic') || s.includes('closed')) return 'Completed';
    if (s.includes('return') || s.includes('checked in')) return 'Returned';
    if (s.includes('cancel')) return 'Cancelled';
    if (s.includes('void')) return 'Void';
    if (s.includes('sold') || s.includes('sale')) return 'Sold';
    if (s.includes('draft') || s.includes('web') || s.includes('quote') || s.includes('pending')) return 'Draft';
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  const primary = tryStr(raw);
  if (primary) return primary;
  const secondary = tryStr(fallbackState);
  return secondary || 'Draft';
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

function normalizeBranchLabel(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'Unassigned';
  const low = s.toLowerCase();
  if (low.includes('manchester')) return 'Manchester';
  if (low.includes('hermon')) return 'Hermon';
  return s;
}

function normalizeUnitTypeName(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.toLowerCase() === 'rough terrian scissor lifts') return 'Rough Terrain Scissor Lifts';
  return s;
}

const UNIT_TYPE_SEGMENT_MAP = {
  'Excavators': 'Earthmoving',
  'Compact Track Loaders': 'Earthmoving',
  'Skid Steer Loaders': 'Earthmoving',
  'Mini Skid Steers': 'Earthmoving',
  'Wheel Loaders': 'Earthmoving',
  'Dozers': 'Earthmoving',
  'Track Dump Buggies': 'Earthmoving',
  'Trenchers': 'Earthmoving',
  'Tractors': 'Earthmoving',

  'Boom Lifts (Self Propelled)': 'Aerial & Lifts',
  'Boom Lifts (Towable)': 'Aerial & Lifts',
  'Scissor Lifts': 'Aerial & Lifts',
  'Rough Terrain Scissor Lifts': 'Aerial & Lifts',
  'Telehandlers': 'Aerial & Lifts',

  'Skid Steer/CTL Attachments': 'Attachments',
  'Excavator Attachments': 'Attachments',
  'Tractor Attachments': 'Attachments',
  'Augers': 'Attachments',

  'Concrete Equipment': 'Compaction & Concrete',
  'Compactors (Plate & Rammer)': 'Compaction & Concrete',
  'Rollers': 'Compaction & Concrete',
  'Saws': 'Compaction & Concrete',

  'Trailers': 'Trailers & Haul',
  'Ground Protection Mats': 'Trailers & Haul',

  'Turf Equipment': 'Landscaping & Tree',
  'Chippers': 'Landscaping & Tree',
  'Stump Grinders': 'Landscaping & Tree',
  'Wood Splitters': 'Landscaping & Tree',

  'Air/Power Tools': 'Power, Air & Tools',
  'Air Compressors': 'Power, Air & Tools',
  'Generators': 'Power, Air & Tools',
  'Light Towers': 'Power, Air & Tools',
  'Pumps': 'Power, Air & Tools',
  'Hydraulic Tools': 'Power, Air & Tools',
  'Miscellaneous Items': 'Power, Air & Tools'
};

export function getSegmentForUnitType(unitType) {
  return UNIT_TYPE_SEGMENT_MAP[normalizeUnitTypeName(unitType)] || 'Power, Air & Tools';
}

function extractStockPrefix(identifier) {
  const s = String(identifier || '').trim();
  if (!s) return '';
  const m = s.match(/^([A-Za-z]*\d{2,5})-/);
  return m ? m[1].toLowerCase() : '';
}

/**
 * Classifies an EZRentOut asset or rental line item into a clean Maine Equipment Rentals unit type.
 * Precedence:
 *  1) Matched website equipment category (exact stock # / title)
 *  2) Matched website equipment stock-prefix family (e.g. "1009-19" -> prefix "1009" -> Excavators)
 *  3) EZRentOut Group Name (if it matches a known unit type)
 *  4) Keyword rules tuned for MER's fleet (attachments checked before parent machines!)
 */
export function classifyEzrUnitType(name, groupName = '', matchedCategory = '') {
  const directCat = normalizeUnitTypeName(matchedCategory);
  if (directCat && UNIT_TYPE_SEGMENT_MAP[directCat]) return directCat;

  const grp = normalizeUnitTypeName(groupName);
  if (grp && UNIT_TYPE_SEGMENT_MAP[grp]) return grp;

  const text = `${name || ''} ${groupName || ''}`.toLowerCase();

  // 1. Attachments FIRST (so "XE55U Cleanout Bucket" or "Skid Steer Pusher" aren't miscounted as full machines!)
  if (
    /\b(bucket|thumb|breaker|hammer|ripp?er|frost tooth|rake|coupler|quick attach)\b/.test(text) &&
    /\b(xe\d+|excav|mini ex|digging|cleanout|trenching|grading|werk-?brau|srs)\b/.test(text)
  ) {
    return 'Excavator Attachments';
  }
  if (/\b(cleanout bucket|digging bucket|trenching bucket|excavator attachment|hydraulic thumb)\b/.test(text)) {
    return 'Excavator Attachments';
  }
  if (
    /\b(sno bandit|snow pusher|pusher|grapple|pallet fork|forks|brush cutter|forestry|harley rake|soil conditioner|snow blower|sweeper|broom|trencher|post driver|stump bucket|bucket|rock bucket|skeleton bucket|tree puller|concrete claw|angle blade|dozer blade|land plane)\b/.test(
      text
    ) &&
    /\b(skid|ctl|mini skid|jrb|attachment|ssl|bobcat|wacker|svl|mt\d+)\b/.test(text)
  ) {
    return 'Skid Steer/CTL Attachments';
  }
  if (/\b(sno bandit|snow pusher|pallet fork|grapple bucket|harley rake|root grapple|brush grapple)\b/.test(text)) {
    return 'Skid Steer/CTL Attachments';
  }
  if (/\b(3pt|3-pt|3 point|pto|rotary cutter|box blade|york rake|landscape rake|post hole|backhoe attachment|tractor attachment)\b/.test(text)) {
    return 'Tractor Attachments';
  }
  if (/\b(auger|auger bit|post hole digger|earth drill)\b/.test(text)) {
    return 'Augers';
  }

  // 2. Aerial & Lifts
  if (/\b(all terrain|rough terrain|rt\b|2669|3369|4069|gs2669|sr2669|gs3369|gs4069)\b/.test(text) && /\b(scissor|lift)\b/.test(text)) {
    return 'Rough Terrain Scissor Lifts';
  }
  if (/\b(scissor lift|xg1930|xg2632|xg3246|xg4047|gs1930|gs2632|gs3246|1930|1932|2632|3246|4047)\b/.test(text)) {
    return 'Scissor Lifts';
  }
  if (/\b(3632t|5533a|tm34|t350|tz34|tz50|towable|lift trailer)\b/.test(text) && /\b(boom|lift|haulotte|nifty|bil-?jax|genie)\b/.test(text)) {
    return 'Boom Lifts (Towable)';
  }
  if (/\b(boom lift|articulating|telescoping|nifty lift|sp64|sp50|sp45|z-?45|z-?60|s-?45|s-?60|s-?65|450aj|600s|manlift|aerial)\b/.test(text)) {
    return 'Boom Lifts (Self Propelled)';
  }
  if (/\b(telehandler|telescopic handler|lull|jlg g\d+|skytrak|xtreme|th\d+|reach forklift|forklift)\b/.test(text)) {
    return 'Telehandlers';
  }

  // 3. Earthmoving & Heavy Equipment
  if (/\b(excavator|mini ex|xe18|xe27|xe35|xe45|xe55|xe60|xe80|xe155|ez17|ez26|ez36|ez50|ez80|et18|kx0|u35|u55|e35|e50|303|305|308)\b/.test(text)) {
    return 'Excavators';
  }
  if (/\b(mini skid|sm100|sm120|dingo|mt100|tx1000|s925tx|vermeer ctx|stand-?on)\b/.test(text)) {
    return 'Mini Skid Steers';
  }
  if (/\b(compact track loader|track loader|tracked skid|ctl\b|st31|st35|st40|st45|st50|svl\d*|t595|t650|t770|259d|279d|289d|299d)\b/.test(text)) {
    return 'Compact Track Loaders';
  }
  if (/\b(skid steer|skidsteer|sw20|sw24|sw28|s650|s770|ssl\b)\b/.test(text)) {
    return 'Skid Steer Loaders';
  }
  if (/\b(wheel loader|wl20|wl28|wl32|wl38|wl52|wl60|wl95|xc9|loader)\b/.test(text) && !/\b(skid|track)\b/.test(text)) {
    return 'Wheel Loaders';
  }
  if (/\b(dozer|bulldozer|d3|d4|d5|d6|450k|550k|650k)\b/.test(text)) {
    return 'Dozers';
  }
  if (/\b(track dump|dump buggy|tracked dumper|power buggy|dt08|dt10|dt15|dt25|mud buggy|cormidi)\b/.test(text)) {
    return 'Track Dump Buggies';
  }
  if (/\b(trencher|rtx\d+|ditch witch|ground hog t-?4)\b/.test(text)) {
    return 'Trenchers';
  }
  if (/\b(tractor|tym|t25|t2515|t394|t474|t494|t574|kubota l\d+|kubota bx)\b/.test(text)) {
    return 'Tractors';
  }

  // 4. Trailers & Haul
  if (/\b(trailer|dump trailer|equipment trailer|utility trailer|enclosed trailer|tilt trailer|flatbed|car hauler|rice \d|n&n|aluma|sure-?trac|cam superline)\b/.test(text)) {
    return 'Trailers';
  }
  if (/\b(ground protection|alturnamat|mud mat|track mat|cribbing|outtrigger pad)\b/.test(text)) {
    return 'Ground Protection Mats';
  }

  // 5. Compaction & Concrete
  if (/\b(compactor|plate compactor|vibratory plate|rammer|jumping jack|tamper|wp1550|bpu|dpu|bs60|bs50)\b/.test(text)) {
    return 'Compactors (Plate & Rammer)';
  }
  if (/\b(roller|rd12|rd18|rd27|rt82|trench roller|ride-?on roller|double drum|smooth drum|padfoot|sheep.?s foot)\b/.test(text)) {
    return 'Rollers';
  }
  if (/\b(saw|floor saw|walk behind saw|curb saw|cut-?off saw|demo saw|tile saw|masonry saw|brick saw|chainsaw|chain saw|pole saw|miter saw|chop saw|k770|k970|ts420|ts700)\b/.test(text)) {
    return 'Saws';
  }
  if (/\b(concrete|trowel|screed|duescreed|vibrator|mixer|mortar|bull float|power float|scarifier|floor grinder|shot blaster|grout|rebar|core drill|jackhammer|breaker|demo hammer|chipping hammer|powerblanket|thawing blanket|curing blanket)\b/.test(text)) {
    return 'Concrete Equipment';
  }

  // 6. Landscaping & Tree
  if (/\b(chipper|brush bandit|vermeer bc|wood chipper|mulcher)\b/.test(text)) {
    return 'Chippers';
  }
  if (/\b(stump grinder|stump cutter|sc\d{2,3}|sg\d+)\b/.test(text)) {
    return 'Stump Grinders';
  }
  if (/\b(log splitter|wood splitter|firewood|splitter)\b/.test(text)) {
    return 'Wood Splitters';
  }
  if (/\b(tiller|aerator|dethatcher|overseeder|sod cutter|bed edger|lawn|turf|mower|brush mower|billy goat|leaf blower|blower|trimmer|weed|hedge|paddle broom|power broom|seeder|spreader|ryan|classen|echo power|stihl br)\b/.test(text)) {
    return 'Turf Equipment';
  }

  // 7. Power, Air, Pumps & Tools
  if (/\b(generator|gen set|whisperwatt|inverter|eu2200|eu3000|eu7000|g25|g50|g70)\b/.test(text)) {
    return 'Generators';
  }
  if (/\b(light tower|balloon light|work light|flood light)\b/.test(text)) {
    return 'Light Towers';
  }
  if (/\b(air compressor|compressor|185 cfm|p185|doosan|sullair|rolair)\b/.test(text)) {
    return 'Air Compressors';
  }
  if (/\b(pump|trash pump|submersible|dewatering|water pump|diaphragm|discharge hose|suction hose|water jetter|jetter|pressure washer|power washer)\b/.test(text)) {
    return 'Pumps';
  }
  if (/\b(hydraulic power pack|hydraulic clamp|hydraulic jack|porta power|hydraulic puller|hydraulic crimp|hydraulic)\b/.test(text)) {
    return 'Hydraulic Tools';
  }
  if (/\b(nailer|stapler|sander|buffer|stripper|scraper|vacuum|hepa|drill|grinder|rotary hammer|impact|grease gun|milwaukee|makita|dewalt|bosch|hilti|carpet|floor|fan|heater|dehumidifier|air scrubber|blower fan|paint sprayer|ladder|scaffold|drywall|hoist|jack|pipe threader|snake|drain cleaner)\b/.test(text)) {
    return 'Air/Power Tools';
  }

  return 'Miscellaneous Items';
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

function extractExplicitTotalPages(payload, headerTotalPages) {
  const fromHeader = Number(headerTotalPages || 0);
  if (Number.isFinite(fromHeader) && fromHeader > 0) return fromHeader;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return 0;
  const tp = Number(
    payload.total_pages ??
      payload.totalPages ??
      payload.meta?.total_pages ??
      payload.pagination?.total_pages ??
      0
  );
  return Number.isFinite(tp) && tp > 0 ? tp : 0;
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
  if (
    normalizedPath.startsWith('//') ||
    /[\r\n\\@]/.test(normalizedPath) ||
    !normalizedPath.includes('.api')
  ) {
    return { ok: false, status: 400, error: 'Invalid EZRentOut API path.' };
  }

  const expectedHost = `${cfg.subdomain}.ezrentout.com`;
  const url = `https://${expectedHost}${normalizedPath}`;
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { ok: false, status: 400, error: 'Invalid EZRentOut endpoint URL.' };
  }
  if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== expectedHost) {
    return { ok: false, status: 400, error: 'Blocked outbound EZRentOut host mismatch.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EZR_TIMEOUT_MS);

  try {
    const res = await fetch(parsedUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      headers: {
        token: cfg.token,
        Accept: '*/*'
      },
      signal: controller.signal
    });

    if (res.status >= 300 && res.status < 400) {
      return {
        ok: false,
        status: 502,
        error: `Blocked unexpected redirect (HTTP ${res.status}) from EZRentOut. Verify EZRENTOUT_SUBDOMAIN.`
      };
    }

    const rateLimit = res.headers.get('X-Rate-Limit') || '';
    const rateRemaining = res.headers.get('X-Rate-Limit-Remaining') || '';
    const retryAfter = res.headers.get('Retry-After') || '';
    const headerTotalPages = res.headers.get('X-Total-Pages') || res.headers.get('Total-Pages') || '';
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
      rateRemaining,
      headerTotalPages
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

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS crm_order_items (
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
      )
    `)
    .run();

  try {
    await db.prepare('ALTER TABLE crm_ezr_assets ADD COLUMN unit_type TEXT').run();
  } catch {
    // column already exists
  }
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
  const [{ results: refs }, { results: eqRows }, { results: assetRows }] = await Promise.all([
    db.prepare('SELECT ref_type, ezr_id, name, email FROM crm_ezr_refs').all(),
    db.prepare('SELECT id, stock_number, title, category FROM equipment').all(),
    db.prepare('SELECT ezr_asset_id, sequence_num, identifier, name, group_name, unit_type, location_name FROM crm_ezr_assets').all()
  ]);

  const locations = new Map();
  const members = new Map();
  const groups = new Map();
  for (const r of refs || []) {
    if (r.ref_type === 'location') locations.set(String(r.ezr_id), r.name);
    if (r.ref_type === 'member') members.set(String(r.ezr_id), r.name || r.email || '');
    if (r.ref_type === 'group') groups.set(String(r.ezr_id), r.name);
  }

  const eqCatByStock = new Map();
  const eqCatByPrefix = new Map();
  const eqCatByTitle = new Map();
  for (const eq of eqRows || []) {
    const cat = normalizeUnitTypeName(eq.category);
    if (!cat) continue;
    const sk = normalizeMatchKey(eq.stock_number);
    if (sk) eqCatByStock.set(sk, cat);
    const pref = extractStockPrefix(eq.stock_number);
    if (pref && !eqCatByPrefix.has(pref)) eqCatByPrefix.set(pref, cat);
    const tk = normalizeMatchKey(eq.title);
    if (tk) eqCatByTitle.set(tk, cat);
  }

  const assetBySeq = new Map();
  const assetByAin = new Map();
  for (const a of assetRows || []) {
    if (a.sequence_num) assetBySeq.set(String(a.sequence_num), a);
    if (a.ezr_asset_id) assetBySeq.set(String(a.ezr_asset_id), a);
    const ainKey = normalizeMatchKey(a.identifier);
    if (ainKey) assetByAin.set(ainKey, a);
  }

  return { locations, members, groups, eqCatByStock, eqCatByPrefix, eqCatByTitle, assetBySeq, assetByAin };
}

function resolveUnitTypeWithRefs(name, ain, seqNum, groupName, refs) {
  // 1. Check already-classified EZRentOut asset
  if (refs && refs.assetBySeq && seqNum) {
    const a = refs.assetBySeq.get(String(seqNum));
    if (a && a.unit_type) return normalizeUnitTypeName(a.unit_type);
  }
  if (refs && refs.assetByAin && ain) {
    const a = refs.assetByAin.get(normalizeMatchKey(ain));
    if (a && a.unit_type) return normalizeUnitTypeName(a.unit_type);
  }

  // 2. Check website equipment exact stock / prefix / title
  let matchedCat = '';
  if (refs && refs.eqCatByStock) {
    const ainKey = normalizeMatchKey(ain);
    const seqKey = normalizeMatchKey(seqNum);
    const nameKey = normalizeMatchKey(name);
    const prefix = extractStockPrefix(ain);
    matchedCat =
      (ainKey && refs.eqCatByStock.get(ainKey)) ||
      (seqKey && refs.eqCatByStock.get(seqKey)) ||
      (nameKey && refs.eqCatByTitle.get(nameKey)) ||
      (prefix && refs.eqCatByPrefix.get(prefix)) ||
      '';
  }

  // 3. Fall back to groupName + heavy-equipment classifier
  return classifyEzrUnitType(name, groupName, matchedCat);
}

function normalizeFilterDate(raw) {
  const s = String(raw || '').trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

function getOrderEffectiveDates(item) {
  const startDate = normalizeIsoDate(
    item.checked_out_on ||
      item.rented_out_on ||
      item.expected_checkedout_date ||
      item.expected_checkout_date ||
      item.from ||
      item.start_date ||
      item.created_at
  );
  const createdDate = normalizeIsoDate(item.created_at || startDate);
  return {
    effDate: startDate || createdDate || '',
    createdDate: createdDate || startDate || ''
  };
}

/**
 * Chunked, resumable read-only sync for one resource at a time.
 * Supports optional date-range filtering (`dateFrom` / `dateTo`) on rental orders
 * with smart skip-without-write for newer pages and early-stop past `dateFrom`.
 */
export async function syncEzrResourceChunk(db, env, adminUser, opts = {}) {
  const resource = String(opts.resource || '').toLowerCase();
  const startPage = Math.max(1, Number(opts.startPage) || 1);
  const maxPages = Math.min(6, Math.max(1, Number(opts.maxPages) || 4));
  const triggerType = opts.triggerType === 'auto_hourly' ? 'auto_hourly' : 'manual';
  const applyFleetStatus = opts.applyFleetStatus !== false;

  let dateFrom = normalizeFilterDate(opts.dateFrom);
  let dateTo = normalizeFilterDate(opts.dateTo);
  if (dateFrom && dateTo && dateFrom > dateTo) {
    const tmp = dateFrom;
    dateFrom = dateTo;
    dateTo = tmp;
  }
  const hasDateFilter = Boolean(dateFrom || dateTo);

  if (resource === 'finalize') {
    return finalizeCrmSync(db, adminUser, {
      triggerType,
      applyFleetStatus,
      rateLimitRemaining: cleanText(opts.rateLimitRemaining || '', 40),
      counts: opts.counts || {},
      dateFrom,
      dateTo,
      syncScope: cleanText(opts.syncScope || '', 60),
      stoppedEarly: Boolean(opts.stoppedEarly)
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

  const requestedOrderCap = Math.min(260, Math.max(16, Number(opts.maxOrderPages) || (hasDateFilter ? 240 : 32)));

  const endpointMap = {
    locations: {
      paths: ['/locations.api?status=active', '/locations.api?status=all', '/locations.api'],
      keys: ['locations', 'data'],
      optional: true,
      paginated: false,
      maxSyncPages: 4,
      minPageFull: 20
    },
    groups: {
      paths: ['/groups.api'],
      keys: ['groups', 'data'],
      optional: true,
      paginated: true,
      maxSyncPages: 10,
      minPageFull: 20
    },
    members: {
      paths: ['/members.api'],
      keys: ['members', 'users', 'data'],
      optional: true,
      paginated: true,
      maxSyncPages: 10,
      minPageFull: 20
    },
    assets: {
      paths: ['/assets.api'],
      keys: ['assets', 'fixed_assets', 'data'],
      optional: true,
      paginated: true,
      maxSyncPages: 45,
      minPageFull: 20
    },
    businesses: {
      paths: ['/businesses.api?filter=all', '/businesses.api'],
      keys: ['businesses', 'data'],
      optional: true,
      paginated: true,
      maxSyncPages: 20,
      minPageFull: 20
    },
    contacts: {
      paths: ['/contacts.api?filter=all', '/contacts.api'],
      keys: ['contacts', 'business_contacts', 'data'],
      optional: true,
      paginated: true,
      maxSyncPages: 20,
      minPageFull: 20
    },
    customers: {
      paths: ['/customers.api'],
      keys: ['customers', 'data'],
      optional: false,
      paginated: true,
      maxSyncPages: 24,
      minPageFull: 20
    },
    orders: {
      paths: ['/baskets.api?filters%5Ball%5D=all', '/baskets.api'],
      keys: ['baskets', 'orders', 'data'],
      optional: true,
      paginated: true,
      maxSyncPages: requestedOrderCap,
      minPageFull: 20
    },
    services: {
      paths: ['/services.api'],
      keys: ['services', 'service_records', 'assets', 'data'],
      optional: true,
      paginated: true,
      maxSyncPages: 10,
      minPageFull: 20
    }
  };

  const spec = endpointMap[resource];
  if (!spec) {
    return { ok: false, status: 400, error: `Unknown sync resource: ${resource}` };
  }

  const refs =
    resource === 'orders' || resource === 'assets'
      ? await getRefMaps(db)
      : { locations: new Map(), members: new Map(), groups: new Map() };

  let page = startPage;
  let pagesFetched = 0;
  let knownTotalPages = 0;
  let syncedCount = 0;
  let scannedCount = 0;
  let skippedNewer = 0;
  let skippedOlder = 0;
  let oldestDateSeen = '';
  let newestDateSeen = '';
  let rateLimit = '';
  let rateRemaining = '';
  let warning = '';
  let activePathIdx = 0;

  // 21-day safety buffer past dateFrom before early-stopping reverse-chronological order pages
  const earlyStopCutoff = dateFrom ? addDaysIso(dateFrom, -21) : '';

  const buildPageUrl = (basePath, pageNum) => {
    if (!spec.paginated && pageNum === 1) return basePath;
    const sep = basePath.includes('?') ? '&' : '?';
    return `${basePath}${sep}page=${pageNum}`;
  };

  for (let i = 0; i < maxPages; i++) {
    if (page > spec.maxSyncPages) {
      return {
        ok: true,
        resource,
        syncedCount,
        scannedCount,
        skippedNewer,
        skippedOlder,
        oldestDateSeen,
        newestDateSeen,
        pagesFetched,
        startPage,
        nextPage: null,
        totalPages: spec.maxSyncPages,
        done: true,
        rateLimit,
        rateRemaining
      };
    }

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
          scannedCount,
          skippedNewer,
          skippedOlder,
          oldestDateSeen,
          newestDateSeen,
          pagesFetched,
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
        scannedCount,
        oldestDateSeen,
        newestDateSeen,
        pagesFetched,
        retryAfter: res.retryAfter || '',
        rateLimit: res.rateLimit || rateLimit,
        rateRemaining: res.rateRemaining || rateRemaining,
        error: res.error
      };
    }

    pagesFetched += 1;
    if (res.rateLimit) rateLimit = res.rateLimit;
    if (res.rateRemaining) rateRemaining = res.rateRemaining;

    const items = extractEzrItems(res.data, spec.keys);
    const explicitTotal = extractExplicitTotalPages(res.data, res.headerTotalPages);
    if (explicitTotal > knownTotalPages) knownTotalPages = explicitTotal;

    if (items.length === 0) {
      return {
        ok: true,
        resource,
        syncedCount,
        scannedCount,
        skippedNewer,
        skippedOlder,
        oldestDateSeen,
        newestDateSeen,
        pagesFetched,
        startPage,
        nextPage: null,
        totalPages: Math.max(page - 1, 1),
        done: true,
        rateLimit,
        rateRemaining
      };
    }

    scannedCount += items.length;
    let stoppedByDate = false;

    if (resource === 'locations') {
      syncedCount += await upsertLocations(db, items);
    } else if (resource === 'groups') {
      syncedCount += await upsertGroups(db, items);
    } else if (resource === 'members') {
      syncedCount += await upsertMembers(db, items);
    } else if (resource === 'businesses') {
      syncedCount += await upsertBusinesses(db, items);
    } else if (resource === 'contacts') {
      syncedCount += await upsertContacts(db, items);
    } else if (resource === 'customers') {
      syncedCount += await upsertCustomers(db, items);
    } else if (resource === 'orders') {
      if (hasDateFilter) {
        const matchedItems = [];
        let pageMaxCreated = '';
        let pageMaxEff = '';

        for (const item of items) {
          const { effDate, createdDate } = getOrderEffectiveDates(item);
          if (effDate) {
            if (!oldestDateSeen || effDate < oldestDateSeen) oldestDateSeen = effDate;
            if (!newestDateSeen || effDate > newestDateSeen) newestDateSeen = effDate;
            if (!pageMaxEff || effDate > pageMaxEff) pageMaxEff = effDate;
          }
          if (createdDate && (!pageMaxCreated || createdDate > pageMaxCreated)) {
            pageMaxCreated = createdDate;
          }

          if (dateTo && effDate && effDate > dateTo) {
            skippedNewer += 1;
            continue;
          }
          if (dateFrom && effDate && effDate < dateFrom) {
            skippedOlder += 1;
            continue;
          }
          matchedItems.push(item);
        }

        if (matchedItems.length > 0) {
          syncedCount += await upsertOrders(db, matchedItems, refs);
        }

        // Smart early-stop: if the entire page was created before (dateFrom - 21d) AND has no rental dates >= dateFrom
        if (
          earlyStopCutoff &&
          pageMaxCreated &&
          pageMaxCreated < earlyStopCutoff &&
          (!pageMaxEff || pageMaxEff < dateFrom)
        ) {
          stoppedByDate = true;
        }
      } else {
        for (const item of items) {
          const { effDate } = getOrderEffectiveDates(item);
          if (effDate) {
            if (!oldestDateSeen || effDate < oldestDateSeen) oldestDateSeen = effDate;
            if (!newestDateSeen || effDate > newestDateSeen) newestDateSeen = effDate;
          }
        }
        syncedCount += await upsertOrders(db, items, refs);
      }
    } else if (resource === 'assets') {
      syncedCount += await upsertAssets(db, items, refs);
    } else if (resource === 'services') {
      syncedCount += await applyServiceRecords(db, items);
    }

    const reachedExplicitEnd = explicitTotal > 0 && page >= explicitTotal;
    const reachedImplicitEnd = explicitTotal === 0 && items.length < (spec.minPageFull || 20);
    if (stoppedByDate || !spec.paginated || reachedExplicitEnd || reachedImplicitEnd || page >= spec.maxSyncPages) {
      return {
        ok: true,
        resource,
        syncedCount,
        scannedCount,
        skippedNewer,
        skippedOlder,
        oldestDateSeen,
        newestDateSeen,
        pagesFetched,
        startPage,
        nextPage: null,
        totalPages: explicitTotal || page,
        done: true,
        stoppedByDate,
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
    scannedCount,
    skippedNewer,
    skippedOlder,
    oldestDateSeen,
    newestDateSeen,
    pagesFetched,
    startPage,
    nextPage: page,
    totalPages: knownTotalPages || Math.min(spec.maxSyncPages, page + 1),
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

async function upsertGroups(db, items) {
  let count = 0;
  for (const item of items) {
    const ezrId = cleanText(item.id ?? item.group_id ?? '', 60);
    const name = cleanText(item.name || item.group_name || item.title || '', 160);
    if (!ezrId || !name) continue;
    await db
      .prepare(`
        INSERT INTO crm_ezr_refs (ref_type, ezr_id, name, is_active, synced_at)
        VALUES ('group', ?, ?, 1, datetime('now'))
        ON CONFLICT(ref_type, ezr_id) DO UPDATE SET
          name = excluded.name,
          synced_at = datetime('now')
      `)
      .bind(ezrId, name)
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

function extractOrderLineItems(item, refs) {
  const out = [];
  const pushList = (arr, kind) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((li, idx) => {
      if (!li || typeof li !== 'object') return;
      const name = cleanText(li.name || li.asset_name || li.title || li.item_name || '', 200);
      if (!name) return;
      const seq = cleanText(li.sequence_num ?? li.asset_id ?? li.fixed_asset_id ?? '', 60);
      const ain = cleanText(li.ain || li.identifier || li.stock_number || '', 80);
      const qty = Math.max(1, Number(li.quantity ?? li.quanity ?? 1) || 1);
      const price = parseMoney(li.price ?? li.net_price ?? li.total_price ?? li.amount ?? 0);
      const duration = cleanText(li.duration || '', 80);
      const rateText = cleanText(li.rate || '', 160);
      const groupName = cleanText(li.group_name || li.category || '', 120);
      const unitType = resolveUnitTypeWithRefs(name, ain, seq, groupName, refs);
      const itemKey = `${kind}:${seq || ain || idx}:${idx}`;
      out.push({
        itemKey,
        assetSequenceNum: seq,
        ain,
        assetName: name,
        unitType,
        itemKind: kind,
        quantity: qty,
        price,
        duration,
        rateText
      });
    });
  };

  pushList(item.fixed_asset_rents, 'fixed_asset');
  pushList(item.stock_asset_rents, 'stock_asset');
  pushList(item.inventory_prices, 'inventory');
  if (!out.length) {
    pushList(item.order_line_items, 'line_item');
    pushList(item.line_items, 'line_item');
    pushList(item.assets, 'asset');
  }
  return out;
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
    const resId = cleanText(item.resource_id ?? '', 60);
    const accountEzrId = bizId ? `biz:${bizId}` : custId ? `cust:${custId}` : resId ? `res:${resId}` : null;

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

    // IMPORTANT: `basket_state` holds string statuses ("checked_out", "completed", "reserved", etc.),
    // whereas numeric `state` is an enum (1 = checked_out / rented out). Check basket_state FIRST!
    const status = normalizeOrderStatus(item.basket_state || item.status, item.state);
    const startDate = normalizeIsoDate(
      item.checked_out_on ||
        item.rented_out_on ||
        item.expected_checkedout_date ||
        item.expected_checkout_date ||
        item.from ||
        item.start_date ||
        item.created_at
    );
    const dueDate = normalizeIsoDate(item.due_date || item.to || item.expected_return_date);
    const returnDate = normalizeIsoDate(item.returned_on || item.return_date || item.completed_on);

    const parsedItems = extractOrderLineItems(item, refs);
    const lineItemSum = parsedItems.reduce((s, li) => s + (Number(li.price) || 0), 0);

    const totalAmount = parseMoney(
      item.net_amount ??
        item.total_amount ??
        item.grand_total ??
        item.gross_amount ??
        item.total_price ??
        item.price ??
        (lineItemSum > 0 ? lineItemSum : 0)
    );
    const paidAmount = parseMoney(
      item.amount_paid ?? item.paid_amount ?? item.cash_paid ?? item.pre_paid_amount ?? 0
    );
    const explicitBal =
      item.amount_due !== undefined || item.balance_due !== undefined
        ? parseMoney(item.amount_due ?? item.balance_due)
        : Math.max(0, totalAmount - paidAmount);
    const balanceDue = status === 'Cancelled' || status === 'Void' ? 0 : Math.max(0, explicitBal);

    const locId = cleanText(item.location_id ?? item.pick_up_location_id ?? item.drop_off_location_id ?? '', 60);
    let locationName = cleanText(
      item.location_name || item.location?.name || refs.locations.get(locId) || '',
      120
    );
    // Fallback: infer branch from first matched asset on the order if location_name is blank
    if (!locationName && parsedItems.length && refs.assetBySeq) {
      for (const li of parsedItems) {
        const a =
          (li.assetSequenceNum && refs.assetBySeq.get(String(li.assetSequenceNum))) ||
          (li.ain && refs.assetByAin && refs.assetByAin.get(normalizeMatchKey(li.ain)));
        if (a && a.location_name) {
          locationName = a.location_name;
          break;
        }
      }
    }

    const repId = cleanText(
      item.assigned_to_id ??
        item.checked_out_by_id ??
        item.reserved_by_id ??
        item.owner_id ??
        item.user_id ??
        item.created_by_id ??
        '',
      60
    );
    const assignedRep = cleanText(
      item.assigned_to_name || item.assigned_to?.name || refs.members.get(repId) || '',
      120
    );

    const itemCount = parsedItems.length || Number(item.items_count || item.line_items_count || item.quantity || 0);
    const itemsSummary = cleanText(
      parsedItems
        .slice(0, 5)
        .map((li) => li.assetName)
        .filter(Boolean)
        .join(', '),
      300
    );

    // Compact raw_json keeping essential fields + full fixed_asset_rents without bloating D1
    const compactRaw = JSON.stringify({
      id: item.id,
      sequence_num: item.sequence_num,
      state: item.state,
      basket_state: item.basket_state,
      resource_id: item.resource_id,
      location_id: item.location_id,
      user_id: item.user_id,
      checked_out_by_id: item.checked_out_by_id,
      reserved_by_id: item.reserved_by_id,
      checked_out_on: item.checked_out_on,
      expected_checkedout_date: item.expected_checkedout_date,
      due_date: item.due_date,
      completed_on: item.completed_on,
      net_amount: item.net_amount ?? item.total_amount ?? totalAmount,
      amount_paid: item.amount_paid ?? paidAmount,
      fixed_asset_rents: Array.isArray(item.fixed_asset_rents) ? item.fixed_asset_rents : [],
      stock_asset_rents: Array.isArray(item.stock_asset_rents) ? item.stock_asset_rents : []
    }).slice(0, 6000);

    const stmts = [
      db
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
          compactRaw
        )
    ];

    for (const li of parsedItems) {
      stmts.push(
        db
          .prepare(`
            INSERT INTO crm_order_items (
              ezr_order_id, item_key, asset_sequence_num, ain, asset_name, unit_type,
              item_kind, quantity, price, duration, rate_text, start_date, location_name, order_status, synced_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(ezr_order_id, item_key) DO UPDATE SET
              asset_sequence_num = excluded.asset_sequence_num,
              ain = excluded.ain,
              asset_name = excluded.asset_name,
              unit_type = excluded.unit_type,
              item_kind = excluded.item_kind,
              quantity = excluded.quantity,
              price = excluded.price,
              duration = excluded.duration,
              rate_text = excluded.rate_text,
              start_date = excluded.start_date,
              location_name = excluded.location_name,
              order_status = excluded.order_status,
              synced_at = datetime('now')
          `)
          .bind(
            rawId,
            li.itemKey,
            li.assetSequenceNum,
            li.ain,
            li.assetName,
            li.unitType,
            li.itemKind,
            li.quantity,
            li.price,
            li.duration,
            li.rateText,
            startDate,
            locationName,
            status
          )
      );
    }

    await db.batch(stmts);
    count += 1;
  }
  return count;
}

async function upsertAssets(db, items, refs) {
  let count = 0;
  const discoveredLocations = new Map();
  const stmts = [];

  for (const item of items) {
    const rawId = cleanText(item.id ?? item.sequence_num ?? '', 60);
    const name = cleanText(item.name || item.title || '', 200);
    if (!rawId || !name) continue;

    const seqNum = cleanText(item.sequence_num || rawId, 60);
    const identifier = cleanText(item.identifier || item.ain || item.serial_number || item.stock_number || '', 80);
    const groupId = cleanText(item.group_id ?? item.group?.id ?? '', 60);
    const groupName = cleanText(
      item.group_name || item.group?.name || item.subgroup_name || (refs.groups && refs.groups.get(groupId)) || '',
      120
    );
    const locId = cleanText(item.location_id ?? '', 60);
    const locName = cleanText(item.location_name || item.location?.name || refs.locations.get(locId) || '', 120);
    if (locId && locName && !discoveredLocations.has(locId)) {
      discoveredLocations.set(locId, locName);
    }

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
    const unitType = resolveUnitTypeWithRefs(name, identifier, seqNum, groupName, refs);

    stmts.push(
      db
        .prepare(`
          INSERT INTO crm_ezr_assets (
            ezr_asset_id, sequence_num, identifier, name, group_name, unit_type, location_name,
            ezr_status, mapped_status, in_maintenance, checked_out_to, synced_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(ezr_asset_id) DO UPDATE SET
            sequence_num = excluded.sequence_num,
            identifier = excluded.identifier,
            name = excluded.name,
            group_name = excluded.group_name,
            unit_type = excluded.unit_type,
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
          unitType,
          locName,
          rawStatus,
          mappedStatus,
          inMaint ? 1 : 0,
          checkedOutTo
        )
    );
    count += 1;
  }

  // Record any location_id -> location_name pairs discovered from assets.api
  for (const [locId, locName] of discoveredLocations.entries()) {
    refs.locations.set(locId, locName);
    stmts.push(
      db
        .prepare(`
          INSERT INTO crm_ezr_refs (ref_type, ezr_id, name, is_active, synced_at)
          VALUES ('location', ?, ?, 1, datetime('now'))
          ON CONFLICT(ref_type, ezr_id) DO UPDATE SET
            name = excluded.name,
            synced_at = datetime('now')
        `)
        .bind(locId, locName)
    );
  }

  if (stmts.length) {
    // Batch in chunks of 40 statements for Cloudflare D1 efficiency
    for (let i = 0; i < stmts.length; i += 40) {
      await db.batch(stmts.slice(i, i + 40));
    }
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

async function finalizeCrmSync(
  db,
  adminUser,
  { triggerType, applyFleetStatus, rateLimitRemaining, counts, dateFrom = '', dateTo = '', syncScope = '', stoppedEarly = false }
) {
  const refs = await getRefMaps(db);

  // 1. Match EZRentOut assets to website equipment, refine unit_type on ALL assets, & optionally update live fleet status
  let fleetUpdatedCount = 0;
  const [{ results: ezrAssets }, { results: siteEquipment }] = await Promise.all([
    db.prepare('SELECT id, ezr_asset_id, sequence_num, identifier, name, group_name, unit_type, location_name, mapped_status FROM crm_ezr_assets').all(),
    db.prepare('SELECT id, stock_number, title, category, status, location FROM equipment').all()
  ]);

  const eqByStock = new Map();
  const eqByPrefix = new Map();
  const eqByNormTitle = new Map();
  for (const eq of siteEquipment || []) {
    const sk = normalizeMatchKey(eq.stock_number);
    if (sk) eqByStock.set(sk, eq);
    const pref = extractStockPrefix(eq.stock_number);
    if (pref && !eqByPrefix.has(pref)) eqByPrefix.set(pref, eq);
    const tk = normalizeMatchKey(eq.title);
    if (tk) eqByNormTitle.set(tk, eq);
  }

  const assetStmts = [];
  for (const asset of ezrAssets || []) {
    let matched = null;
    const idKey = normalizeMatchKey(asset.identifier);
    const seqKey = normalizeMatchKey(asset.sequence_num);
    const nameKey = normalizeMatchKey(asset.name);
    const prefix = extractStockPrefix(asset.identifier);

    if (idKey && eqByStock.has(idKey)) matched = eqByStock.get(idKey);
    else if (seqKey && eqByStock.has(seqKey)) matched = eqByStock.get(seqKey);
    else if (nameKey && eqByNormTitle.has(nameKey)) matched = eqByNormTitle.get(nameKey);

    const familyCat = matched ? matched.category : prefix && eqByPrefix.has(prefix) ? eqByPrefix.get(prefix).category : '';
    const unitType = classifyEzrUnitType(asset.name, asset.group_name, familyCat);

    assetStmts.push(
      db
        .prepare('UPDATE crm_ezr_assets SET matched_equipment_id = ?, unit_type = ? WHERE id = ?')
        .bind(matched ? matched.id : null, unitType, asset.id)
    );

    if (matched && applyFleetStatus) {
      const nextStatus = asset.mapped_status || matched.status || 'Available';
      const ezrBranch = normalizeBranchLabel(asset.location_name);
      const nextLocation = ezrBranch === 'Manchester' || ezrBranch === 'Hermon' ? ezrBranch : matched.location || 'Manchester';
      if (matched.status !== nextStatus || matched.location !== nextLocation) {
        assetStmts.push(
          db
            .prepare("UPDATE equipment SET status = ?, location = ?, updated_at = datetime('now') WHERE id = ?")
            .bind(nextStatus, nextLocation, matched.id)
        );
        fleetUpdatedCount += 1;
      }
    }
  }
  for (let i = 0; i < assetStmts.length; i += 40) {
    await db.batch(assetStmts.slice(i, i + 40));
  }

  // 2. Reconcile order statuses, account linkage, reps, locations & order items
  const [{ results: accounts }, { results: orders }] = await Promise.all([
    db.prepare('SELECT id, ezr_id, account_type, name, company_name, parent_ezr_business_id, assigned_rep, preferred_branch FROM crm_accounts').all(),
    db.prepare('SELECT * FROM crm_orders').all()
  ]);

  const statsByAccId = new Map();
  const accByEzrId = new Map();
  const accByRawId = new Map();
  const accByNormName = new Map();

  for (const acc of accounts || []) {
    if (acc.ezr_id) {
      accByEzrId.set(acc.ezr_id, acc);
      const rawPart = String(acc.ezr_id).split(':').slice(1).join(':');
      if (rawPart && !accByRawId.has(rawPart)) accByRawId.set(rawPart, acc);
    }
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

  const orderFixStmts = [];
  for (const ord of orders || []) {
    const normalizedStatus = normalizeOrderStatus(ord.status);
    let targetAcc = ord.account_ezr_id ? accByEzrId.get(ord.account_ezr_id) : null;
    if (!targetAcc && ord.account_ezr_id && ord.account_ezr_id.startsWith('res:')) {
      const rawId = ord.account_ezr_id.slice(4);
      targetAcc =
        accByEzrId.get(`biz:${rawId}`) ||
        accByEzrId.get(`cust:${rawId}`) ||
        accByEzrId.get(`contact:${rawId}`) ||
        accByRawId.get(rawId) ||
        null;
    }
    if (!targetAcc && ord.business_name) {
      targetAcc = accByNormName.get(normalizeMatchKey(ord.business_name));
    }
    if (!targetAcc && ord.customer_name) {
      targetAcc = accByNormName.get(normalizeMatchKey(ord.customer_name));
    }

    if (
      normalizedStatus !== ord.status ||
      (targetAcc && targetAcc.ezr_id && ord.account_ezr_id !== targetAcc.ezr_id)
    ) {
      orderFixStmts.push(
        db
          .prepare('UPDATE crm_orders SET status = ?, account_ezr_id = COALESCE(?, account_ezr_id), customer_name = CASE WHEN customer_name = \'EZRentOut Customer\' AND ? != \'\' THEN ? ELSE customer_name END WHERE id = ?')
          .bind(
            normalizedStatus,
            targetAcc ? targetAcc.ezr_id : null,
            targetAcc ? targetAcc.name : '',
            targetAcc ? targetAcc.name : '',
            ord.id
          )
      );
    }

    if (normalizedStatus === 'Cancelled' || normalizedStatus === 'Void') continue;
    if (!targetAcc) continue;

    const st = statsByAccId.get(targetAcc.id);
    if (!st) continue;
    st.orderCount += 1;
    if (normalizedStatus === 'Rented Out' || normalizedStatus === 'Booked') {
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
      const br = normalizeBranchLabel(ord.location_name);
      if (br !== 'Unassigned') st.preferredBranch = br;
    }
  }
  for (let i = 0; i < orderFixStmts.length; i += 40) {
    await db.batch(orderFixStmts.slice(i, i + 40));
  }

  // 3. Recompute account lifetime metrics & health tiers
  const nowMs = Date.now();
  const accStmts = [];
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

    accStmts.push(
      db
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
    );
  }
  for (let i = 0; i < accStmts.length; i += 40) {
    await db.batch(accStmts.slice(i, i + 40));
  }

  const rangeNote =
    dateFrom || dateTo
      ? `Range ${dateFrom || 'Start'} → ${dateTo || 'Latest'}`
      : 'Recent Window';
  const scopeNote = syncScope ? ` · ${syncScope}` : '';
  const stopNote = stoppedEarly ? ' (stopped early & finalized)' : '';
  const summaryMsg = `${rangeNote}${scopeNote}${stopNote} — ${Number(counts.orders) || 0} orders, ${(ezrAssets || []).length} assets classified, ${fleetUpdatedCount} website status update(s).`;

  // 4. Record completed sync audit log & freshness timestamp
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
      Number(counts.locations) || refs.locations.size || 0,
      Number(counts.members) || 0,
      fleetUpdatedCount,
      rateLimitRemaining || '',
      summaryMsg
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

// =========================================================================
// WEEKLY DATE HELPERS (ISO Monday–Sunday Weeks)
// =========================================================================
function getIsoWeekMonday(dateStr) {
  const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(dt.getTime())) return '';
  const dow = dt.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  dt.setUTCDate(dt.getUTCDate() + diffToMon);
  return dt.toISOString().slice(0, 10);
}

function addDaysIso(isoDate, days) {
  const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
  return dt.toISOString().slice(0, 10);
}

function formatShortWeekLabel(monIso) {
  const m = String(monIso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return monIso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}`;
}

/**
 * Fallback parser for legacy crm_orders rows synced before `crm_order_items` existed:
 * extracts `fixed_asset_rents` / `location_id` / `user_id` safely from stored `raw_json`
 * even if `raw_json` was truncated at 4000 chars.
 */
function parseLegacyOrderFallback(rawJson, refs) {
  const result = { items: [], locationName: '', repName: '', basketState: '' };
  if (!rawJson || typeof rawJson !== 'string') return result;

  try {
    const obj = JSON.parse(rawJson);
    result.basketState = obj.basket_state || obj.status || '';
    const locId = cleanText(obj.location_id ?? obj.pick_up_location_id ?? '', 60);
    if (locId && refs.locations.has(locId)) result.locationName = refs.locations.get(locId);
    const repId = cleanText(
      obj.assigned_to_id ?? obj.checked_out_by_id ?? obj.reserved_by_id ?? obj.user_id ?? '',
      60
    );
    if (repId && refs.members.has(repId)) result.repName = refs.members.get(repId);
    result.items = extractOrderLineItems(obj, refs);
    return result;
  } catch {
    // Truncated JSON fallback — regex-extract fixed_asset_rents array + header metadata
    const rentsMatch = rawJson.match(/"fixed_asset_rents"\s*:\s*(\[[\s\S]*?\])(?=\s*,\s*"[a-zA-Z0-9_]+")/);
    if (rentsMatch) {
      try {
        const arr = JSON.parse(rentsMatch[1]);
        result.items = extractOrderLineItems({ fixed_asset_rents: arr }, refs);
      } catch {
        // ignore
      }
    }
    const locMatch = rawJson.match(/"location_id"\s*:\s*(\d+)/);
    if (locMatch && refs.locations.has(locMatch[1])) {
      result.locationName = refs.locations.get(locMatch[1]);
    }
    const repMatch =
      rawJson.match(/"checked_out_by_id"\s*:\s*(\d+)/) ||
      rawJson.match(/"reserved_by_id"\s*:\s*(\d+)/) ||
      rawJson.match(/"user_id"\s*:\s*(\d+)/);
    if (repMatch && refs.members.has(repMatch[1])) {
      result.repName = refs.members.get(repMatch[1]);
    }
    return result;
  }
}

/**
 * Builds comprehensive EZRentOut-powered Fleet Utilization, Unit-Type Revenue,
 * Weekly Rental Stats, Branch/Rep Leaderboards & Sankey payload for `/admin` Analytics.
 */
export async function buildCrmAnalyticsPayload(db) {
  try {
    await ensureCrmTables(db);
    const [
      { results: accounts },
      { results: orders },
      { results: orderItems },
      { results: assets },
      { results: eqRows },
      { results: refRows },
      lastSyncRow
    ] = await Promise.all([
      db.prepare('SELECT id, ezr_id, account_type, name, preferred_branch, assigned_rep, tier, lifetime_spend, open_balance, order_count, active_order_count, last_order_date FROM crm_accounts').all(),
      db.prepare('SELECT ezr_order_id, order_number, account_ezr_id, customer_name, business_name, status, start_date, due_date, total_amount, paid_amount, balance_due, location_name, assigned_rep, item_count, raw_json FROM crm_orders').all(),
      db.prepare('SELECT ezr_order_id, asset_sequence_num, ain, asset_name, unit_type, quantity, price, duration, start_date, location_name, order_status FROM crm_order_items').all(),
      db.prepare('SELECT ezr_asset_id, sequence_num, identifier, name, group_name, unit_type, location_name, mapped_status, in_maintenance, matched_equipment_id FROM crm_ezr_assets').all(),
      db.prepare('SELECT id, stock_number, title, category FROM equipment').all(),
      db.prepare('SELECT ref_type, ezr_id, name, email FROM crm_ezr_refs').all(),
      db.prepare("SELECT value FROM site_settings WHERE key = 'crm_last_sync_at'").first()
    ]);

    const accList = accounts || [];
    const ordList = orders || [];
    const dbItemList = orderItems || [];
    const assetList = assets || [];

    // Build lookup maps for fast classification & enrichment
    const locations = new Map();
    const members = new Map();
    const groups = new Map();
    for (const r of refRows || []) {
      if (r.ref_type === 'location') locations.set(String(r.ezr_id), r.name);
      if (r.ref_type === 'member') members.set(String(r.ezr_id), r.name || r.email || '');
      if (r.ref_type === 'group') groups.set(String(r.ezr_id), r.name);
    }

    const eqCatById = new Map();
    const eqCatByStock = new Map();
    const eqCatByPrefix = new Map();
    const eqCatByTitle = new Map();
    for (const eq of eqRows || []) {
      const cat = normalizeUnitTypeName(eq.category);
      if (!cat) continue;
      eqCatById.set(eq.id, cat);
      const sk = normalizeMatchKey(eq.stock_number);
      if (sk) eqCatByStock.set(sk, cat);
      const pref = extractStockPrefix(eq.stock_number);
      if (pref && !eqCatByPrefix.has(pref)) eqCatByPrefix.set(pref, cat);
      const tk = normalizeMatchKey(eq.title);
      if (tk) eqCatByTitle.set(tk, cat);
    }

    const assetBySeq = new Map();
    const assetByAin = new Map();
    const enrichedAssets = [];

    for (const a of assetList) {
      const matchedCat =
        (a.matched_equipment_id && eqCatById.get(a.matched_equipment_id)) ||
        (a.identifier && eqCatByStock.get(normalizeMatchKey(a.identifier))) ||
        (a.identifier && eqCatByPrefix.get(extractStockPrefix(a.identifier))) ||
        (a.name && eqCatByTitle.get(normalizeMatchKey(a.name))) ||
        '';
      const unitType = normalizeUnitTypeName(a.unit_type) || classifyEzrUnitType(a.name, a.group_name, matchedCat);
      const branch = normalizeBranchLabel(a.location_name);
      const status = a.in_maintenance ? 'Maintenance' : a.mapped_status || 'Available';
      const item = { ...a, unitType, segment: getSegmentForUnitType(unitType), branch, status };
      enrichedAssets.push(item);
      if (a.sequence_num) assetBySeq.set(String(a.sequence_num), item);
      if (a.ezr_asset_id) assetBySeq.set(String(a.ezr_asset_id), item);
      if (a.identifier) assetByAin.set(normalizeMatchKey(a.identifier), item);
    }

    const refs = { locations, members, groups, eqCatByStock, eqCatByPrefix, eqCatByTitle, assetBySeq, assetByAin };

    // Index persisted crm_order_items by ezr_order_id
    const itemsByOrder = new Map();
    for (const li of dbItemList) {
      const oid = String(li.ezr_order_id);
      if (!itemsByOrder.has(oid)) itemsByOrder.set(oid, []);
      itemsByOrder.get(oid).push({
        assetSequenceNum: li.asset_sequence_num || '',
        ain: li.ain || '',
        assetName: li.asset_name || '',
        unitType: normalizeUnitTypeName(li.unit_type) || resolveUnitTypeWithRefs(li.asset_name, li.ain, li.asset_sequence_num, '', refs),
        quantity: Math.max(1, Number(li.quantity) || 1),
        price: Number(li.price) || 0,
        duration: li.duration || ''
      });
    }

    // Normalize orders & merge fallback line items / rep / branch from raw_json if needed
    const validOrders = [];
    for (const o of ordList) {
      const oid = String(o.ezr_order_id);
      let lineItems = itemsByOrder.get(oid) || [];
      let locName = o.location_name || '';
      let repName = o.assigned_rep || '';
      let rawStatus = o.status;

      if (!lineItems.length || !locName || !repName || /^\d+$/.test(String(rawStatus || ''))) {
        const fb = parseLegacyOrderFallback(o.raw_json, refs);
        if (!lineItems.length && fb.items.length) lineItems = fb.items;
        if (!locName && fb.locationName) locName = fb.locationName;
        if (!repName && fb.repName) repName = fb.repName;
        if (fb.basketState) rawStatus = fb.basketState;
      }

      // Infer branch from matched asset on the order if still blank
      if (!locName && lineItems.length) {
        for (const li of lineItems) {
          const matchedAsset =
            (li.assetSequenceNum && assetBySeq.get(String(li.assetSequenceNum))) ||
            (li.ain && assetByAin.get(normalizeMatchKey(li.ain)));
          if (matchedAsset && matchedAsset.location_name) {
            locName = matchedAsset.location_name;
            break;
          }
        }
      }

      const status = normalizeOrderStatus(rawStatus, o.status);
      if (status === 'Cancelled' || status === 'Void') continue;

      const branch = normalizeBranchLabel(locName);
      const startDate = normalizeIsoDate(o.start_date || o.due_date);
      const totalAmount = Number(o.total_amount) || 0;
      const paidAmount = Number(o.paid_amount) || 0;
      const balanceDue = Math.max(0, Number(o.balance_due) || 0);

      validOrders.push({
        ...o,
        status,
        branch,
        repName: repName || 'Unassigned',
        startDate,
        totalAmount,
        paidAmount,
        balanceDue,
        lineItems
      });
    }

    // 1. Live Fleet Utilization Aggregates (across ALL 686 EZRentOut assets!)
    const totalAssets = enrichedAssets.length;
    const assetsOnRent = enrichedAssets.filter((a) => a.status === 'On Rent').length;
    const assetsAvailable = enrichedAssets.filter((a) => a.status === 'Available').length;
    const assetsMaintenance = enrichedAssets.filter((a) => a.status === 'Maintenance').length;
    const assetsOther = Math.max(0, totalAssets - assetsOnRent - assetsAvailable - assetsMaintenance);
    const activeFleet = Math.max(0, totalAssets - assetsMaintenance - assetsOther);
    const liveUtilizationPct = activeFleet > 0 ? Math.round((assetsOnRent / activeFleet) * 1000) / 10 : 0;
    const grossUtilizationPct = totalAssets > 0 ? Math.round((assetsOnRent / totalAssets) * 1000) / 10 : 0;

    // 2. Unit Type Performance Matrix (Live Fleet Utilization + Total Rental Revenue per Unit Type)
    const utMap = new Map();
    const ensureUt = (ut) => {
      const key = normalizeUnitTypeName(ut) || 'Miscellaneous Items';
      if (!utMap.has(key)) {
        utMap.set(key, {
          unitType: key,
          segment: getSegmentForUnitType(key),
          totalUnits: 0,
          onRent: 0,
          available: 0,
          maintenance: 0,
          manchesterUnits: 0,
          manchesterAvailable: 0,
          manchesterOnRent: 0,
          manchesterMaintenance: 0,
          hermonUnits: 0,
          hermonAvailable: 0,
          hermonOnRent: 0,
          hermonMaintenance: 0,
          totalRevenue: 0,
          rentalCount: 0,
          orderIds: new Set()
        });
      }
      return utMap.get(key);
    };

    for (const a of enrichedAssets) {
      const row = ensureUt(a.unitType);
      row.totalUnits += 1;
      if (a.status === 'On Rent') row.onRent += 1;
      else if (a.status === 'Maintenance') row.maintenance += 1;
      else if (a.status === 'Available') row.available += 1;

      if (a.branch === 'Manchester') {
        row.manchesterUnits += 1;
        if (a.status === 'Available') row.manchesterAvailable += 1;
        else if (a.status === 'On Rent') row.manchesterOnRent += 1;
        else if (a.status === 'Maintenance') row.manchesterMaintenance += 1;
      } else if (a.branch === 'Hermon') {
        row.hermonUnits += 1;
        if (a.status === 'Available') row.hermonAvailable += 1;
        else if (a.status === 'On Rent') row.hermonOnRent += 1;
        else if (a.status === 'Maintenance') row.hermonMaintenance += 1;
      }
    }

    // 3. Branch, Rep, Weekly, Monthly, Top Machine, and Sankey Aggregations from Orders + Line Items
    const branchMap = new Map();
    const ensureBranch = (br) => {
      if (!branchMap.has(br)) {
        branchMap.set(br, {
          branch: br,
          totalUnits: 0,
          onRent: 0,
          available: 0,
          maintenance: 0,
          orders: 0,
          revenue: 0,
          unitsRented: 0
        });
      }
      return branchMap.get(br);
    };

    for (const a of enrichedAssets) {
      const b = ensureBranch(a.branch);
      b.totalUnits += 1;
      if (a.status === 'On Rent') b.onRent += 1;
      else if (a.status === 'Maintenance') b.maintenance += 1;
      else if (a.status === 'Available') b.available += 1;
    }

    const repMap = new Map();
    const weeklyMap = new Map();
    const monthlyMap = new Map();
    const machineMap = new Map();

    // Sankey accumulators
    const bump = (map, a, b, val) => {
      if (val <= 0) return;
      const k = `${a}|||${b}`;
      map.set(k, (map.get(k) || 0) + val);
    };
    const toLinks = (map, p1, p2) =>
      Array.from(map.entries()).map(([k, value]) => {
        const [a, b] = k.split('|||');
        return { source: `${p1}:${a}`, target: `${p2}:${b}`, sourceLabel: a, targetLabel: b, value: Math.round(value * 100) / 100 };
      });

    // Customer Revenue Sankey
    const accByEzr = new Map();
    for (const a of accList) {
      if (a.ezr_id) accByEzr.set(a.ezr_id, a);
    }
    const custRev01 = new Map();
    const custRev12 = new Map();
    const custCnt01 = new Map();
    const custCnt12 = new Map();

    // Unit Type Revenue Sankey (Segment -> Unit Type -> Order Status)
    const utRev01 = new Map();
    const utRev12 = new Map();
    const utCnt01 = new Map();
    const utCnt12 = new Map();

    let totalRevenue = 0;
    let activeOrders = 0;
    let activeRevenue = 0;
    let completedOrders = 0;
    let totalPaid = 0;
    let openBalance = 0;
    let totalUnitRentals = 0;
    let totalItemRevenue = 0;
    let earliestOrderDate = '';
    let latestOrderDate = '';

    for (const o of validOrders) {
      totalRevenue += o.totalAmount;
      totalPaid += o.paidAmount;
      openBalance += o.balanceDue;
      if (o.status === 'Rented Out' || o.status === 'Booked') {
        activeOrders += 1;
        activeRevenue += o.totalAmount;
      }
      if (o.status === 'Completed' || o.status === 'Returned') {
        completedOrders += 1;
      }
      if (o.startDate) {
        if (!earliestOrderDate || o.startDate < earliestOrderDate) earliestOrderDate = o.startDate;
        if (!latestOrderDate || o.startDate > latestOrderDate) latestOrderDate = o.startDate;
      }

      // Branch order totals
      const brRow = ensureBranch(o.branch);
      brRow.orders += 1;
      brRow.revenue += o.totalAmount;

      // Staff rep totals
      if (o.repName && o.repName !== 'Unassigned') {
        const rep = repMap.get(o.repName) || { rep: o.repName, orders: 0, activeOrders: 0, revenue: 0 };
        rep.orders += 1;
        if (o.status === 'Rented Out' || o.status === 'Booked') rep.activeOrders += 1;
        rep.revenue += o.totalAmount;
        repMap.set(o.repName, rep);
      }

      // Weekly bucket
      const weekMon = getIsoWeekMonday(o.startDate);
      let wk = null;
      if (weekMon) {
        wk = weeklyMap.get(weekMon) || {
          weekStart: weekMon,
          weekEnd: addDaysIso(weekMon, 6),
          label: formatShortWeekLabel(weekMon),
          revenue: 0,
          orders: 0,
          unitsRented: 0,
          manchesterRevenue: 0,
          hermonRevenue: 0,
          otherRevenue: 0,
          paidAmount: 0,
          balanceDue: 0,
          unitTypeRev: new Map()
        };
        wk.revenue += o.totalAmount;
        wk.orders += 1;
        wk.paidAmount += o.paidAmount;
        wk.balanceDue += o.balanceDue;
        if (o.branch === 'Manchester') wk.manchesterRevenue += o.totalAmount;
        else if (o.branch === 'Hermon') wk.hermonRevenue += o.totalAmount;
        else wk.otherRevenue += o.totalAmount;
        weeklyMap.set(weekMon, wk);
      }

      // Monthly bucket
      const ym = String(o.startDate || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) {
        const mRow = monthlyMap.get(ym) || { month: ym, revenue: 0, orders: 0 };
        mRow.revenue += o.totalAmount;
        mRow.orders += 1;
        monthlyMap.set(ym, mRow);
      }

      // Customer Sankey
      const acc = o.account_ezr_id ? accByEzr.get(o.account_ezr_id) : null;
      const leftBucket = o.business_name || acc?.account_type === 'Business' ? 'B2B Contractors' : 'Individual Renters';
      const tierBucket = acc?.tier || 'Active';
      bump(custCnt01, leftBucket, tierBucket, 1);
      bump(custCnt12, tierBucket, o.status, 1);
      if (o.totalAmount > 0) {
        bump(custRev01, leftBucket, tierBucket, o.totalAmount);
        bump(custRev12, tierBucket, o.status, o.totalAmount);
      }

      // Line Items -> Unit Type Revenue & Top Machines
      const orderLineItems = o.lineItems || [];
      if (orderLineItems.length > 0) {
        const rawLineSum = orderLineItems.reduce((s, li) => s + Math.max(0, Number(li.price) || 0), 0);
        for (const li of orderLineItems) {
          const qty = Math.max(1, Number(li.quantity) || 1);
          const itemRev = Number(li.price) > 0
            ? Number(li.price)
            : rawLineSum === 0 && o.totalAmount > 0
              ? o.totalAmount / orderLineItems.length
              : 0;
          const utRow = ensureUt(li.unitType);
          utRow.totalRevenue += itemRev;
          utRow.rentalCount += qty;
          utRow.orderIds.add(o.ezr_order_id);
          totalUnitRentals += qty;
          totalItemRevenue += itemRev;
          brRow.unitsRented += qty;

          if (wk) {
            wk.unitsRented += qty;
            wk.unitTypeRev.set(utRow.unitType, (wk.unitTypeRev.get(utRow.unitType) || 0) + itemRev);
          }

          bump(utCnt01, utRow.segment, utRow.unitType, qty);
          bump(utCnt12, utRow.unitType, o.status, qty);
          if (itemRev > 0) {
            bump(utRev01, utRow.segment, utRow.unitType, itemRev);
            bump(utRev12, utRow.unitType, o.status, itemRev);
          }

          // Top Machines
          const mKey = li.ain || li.assetSequenceNum || li.assetName;
          const matchedAsset =
            (li.assetSequenceNum && assetBySeq.get(String(li.assetSequenceNum))) ||
            (li.ain && assetByAin.get(normalizeMatchKey(li.ain)));
          const mRow = machineMap.get(mKey) || {
            name: li.assetName,
            ain: li.ain || li.assetSequenceNum || '',
            unitType: utRow.unitType,
            segment: utRow.segment,
            branch: matchedAsset ? matchedAsset.branch : o.branch,
            mappedStatus: matchedAsset ? matchedAsset.status : 'Available',
            rentalCount: 0,
            totalRevenue: 0
          };
          mRow.rentalCount += qty;
          mRow.totalRevenue += itemRev;
          machineMap.set(mKey, mRow);
        }
      } else if (o.totalAmount > 0) {
        // Order without line items -> count in Miscellaneous Items so total matches
        const utRow = ensureUt('Miscellaneous Items');
        utRow.totalRevenue += o.totalAmount;
        utRow.rentalCount += Math.max(1, Number(o.item_count) || 1);
        utRow.orderIds.add(o.ezr_order_id);
        totalUnitRentals += Math.max(1, Number(o.item_count) || 1);
        totalItemRevenue += o.totalAmount;
        if (wk) wk.unitsRented += Math.max(1, Number(o.item_count) || 1);
      }
    }

    // Build Live EZRentOut Fleet Utilization Sankey (686 real assets: Branch -> Segment -> Unit Type -> Status)
    const fleetUtil01 = new Map();
    const fleetUtil12 = new Map();
    const fleetUtil23 = new Map();
    const topAssetUnitTypes = new Set(
      Array.from(utMap.values())
        .sort((a, b) => b.totalUnits - a.totalUnits)
        .slice(0, 10)
        .map((u) => u.unitType)
    );
    for (const a of enrichedAssets) {
      const brLabel = a.branch === 'Manchester' ? 'Manchester Yard' : a.branch === 'Hermon' ? 'Hermon Yard' : 'Other Yard';
      const utLabel = topAssetUnitTypes.has(a.unitType) ? a.unitType : 'Other Unit Types';
      bump(fleetUtil01, brLabel, a.segment, 1);
      bump(fleetUtil12, a.segment, utLabel, 1);
      bump(fleetUtil23, utLabel, a.status, 1);
    }

    // Finalize Unit Type Stats
    const revDenom = totalItemRevenue > 0 ? totalItemRevenue : 1;
    const unitTypeStats = Array.from(utMap.values())
      .map((u) => {
        const activeFl = Math.max(0, u.totalUnits - u.maintenance);
        const utilPct = activeFl > 0 ? Math.round((u.onRent / activeFl) * 1000) / 10 : 0;
        const rev = Math.round(u.totalRevenue * 100) / 100;
        return {
          unitType: u.unitType,
          segment: u.segment,
          totalUnits: u.totalUnits,
          onRent: u.onRent,
          available: u.available,
          maintenance: u.maintenance,
          activeFleet: activeFl,
          utilizationPct: utilPct,
          totalRevenue: rev,
          rentalCount: u.rentalCount,
          orderCount: u.orderIds.size,
          revenuePerUnit: u.totalUnits > 0 ? Math.round((rev / u.totalUnits) * 100) / 100 : 0,
          revenuePerRental: u.rentalCount > 0 ? Math.round((rev / u.rentalCount) * 100) / 100 : 0,
          revenueSharePct: totalItemRevenue > 0 ? Math.round((rev / revDenom) * 1000) / 10 : 0,
          manchesterUnits: u.manchesterUnits,
          manchesterAvailable: u.manchesterAvailable,
          manchesterOnRent: u.manchesterOnRent,
          manchesterMaintenance: u.manchesterMaintenance,
          hermonUnits: u.hermonUnits,
          hermonAvailable: u.hermonAvailable,
          hermonOnRent: u.hermonOnRent,
          hermonMaintenance: u.hermonMaintenance
        };
      })
      .sort((a, b) => b.totalRevenue - a.totalRevenue || b.utilizationPct - a.utilizationPct || b.totalUnits - a.totalUnits);

    // Fill continuous calendar weeks between earliest synced week & current week (+1w max so far-future 2027 bookings don't pad empty zero weeks)
    const currentWeekMon = getIsoWeekMonday(new Date().toISOString().slice(0, 10));
    const maxChartWeek = currentWeekMon ? addDaysIso(currentWeekMon, 7) : '9999-12-31';
    const rawWeekKeys = Array.from(weeklyMap.keys())
      .filter((k) => k <= maxChartWeek)
      .sort();
    const weeklyStats = [];
    if (rawWeekKeys.length) {
      let cursor = rawWeekKeys[0];
      const lastWk = rawWeekKeys[rawWeekKeys.length - 1];
      let guard = 0;
      while (cursor <= lastWk && guard < 60) {
        guard += 1;
        const wk = weeklyMap.get(cursor);
        if (wk) {
          let topUt = '';
          let topUtVal = -1;
          for (const [k, v] of wk.unitTypeRev.entries()) {
            if (v > topUtVal) {
              topUt = k;
              topUtVal = v;
            }
          }
          weeklyStats.push({
            weekStart: wk.weekStart,
            weekEnd: wk.weekEnd,
            label: wk.label,
            revenue: Math.round(wk.revenue * 100) / 100,
            orders: wk.orders,
            unitsRented: wk.unitsRented,
            avgOrderValue: wk.orders > 0 ? Math.round((wk.revenue / wk.orders) * 100) / 100 : 0,
            manchesterRevenue: Math.round(wk.manchesterRevenue * 100) / 100,
            hermonRevenue: Math.round(wk.hermonRevenue * 100) / 100,
            otherRevenue: Math.round(wk.otherRevenue * 100) / 100,
            paidAmount: Math.round(wk.paidAmount * 100) / 100,
            balanceDue: Math.round(wk.balanceDue * 100) / 100,
            topUnitType: topUt
          });
        } else {
          weeklyStats.push({
            weekStart: cursor,
            weekEnd: addDaysIso(cursor, 6),
            label: formatShortWeekLabel(cursor),
            revenue: 0,
            orders: 0,
            unitsRented: 0,
            avgOrderValue: 0,
            manchesterRevenue: 0,
            hermonRevenue: 0,
            otherRevenue: 0,
            paidAmount: 0,
            balanceDue: 0,
            topUnitType: ''
          });
        }
        cursor = addDaysIso(cursor, 7);
      }
    }

    const weeksCovered = weeklyStats.length;
    const avgWeeklyRevenue = weeksCovered > 0 ? Math.round((totalRevenue / weeksCovered) * 100) / 100 : 0;
    const avgWeeklyOrders = weeksCovered > 0 ? Math.round((validOrders.length / weeksCovered) * 10) / 10 : 0;
    const avgWeeklyUnits = weeksCovered > 0 ? Math.round((totalUnitRentals / weeksCovered) * 10) / 10 : 0;
    const latestWk = weeklyStats[weeklyStats.length - 1] || null;
    const prevWk = weeklyStats[weeklyStats.length - 2] || null;
    const wowRevenuePct =
      latestWk && prevWk && prevWk.revenue > 0
        ? Math.round(((latestWk.revenue - prevWk.revenue) / prevWk.revenue) * 1000) / 10
        : null;

    const branchStats = Array.from(branchMap.values())
      .filter((b) => b.totalUnits > 0 || b.orders > 0)
      .map((b) => {
        const activeFl = Math.max(0, b.totalUnits - b.maintenance);
        return {
          ...b,
          activeFleet: activeFl,
          utilizationPct: activeFl > 0 ? Math.round((b.onRent / activeFl) * 1000) / 10 : 0,
          revenue: Math.round(b.revenue * 100) / 100,
          avgOrderValue: b.orders > 0 ? Math.round((b.revenue / b.orders) * 100) / 100 : 0
        };
      })
      .sort((a, b) => b.totalUnits - a.totalUnits || b.revenue - a.revenue);

    const repStats = Array.from(repMap.values())
      .map((r) => ({
        ...r,
        revenue: Math.round(r.revenue * 100) / 100,
        avgOrderValue: r.orders > 0 ? Math.round((r.revenue / r.orders) * 100) / 100 : 0
      }))
      .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders)
      .slice(0, 12);

    const topMachines = Array.from(machineMap.values())
      .map((m) => ({ ...m, totalRevenue: Math.round(m.totalRevenue * 100) / 100 }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue || b.rentalCount - a.rentalCount)
      .slice(0, 15);

    const b2bCount = accList.filter((a) => a.account_type === 'Business').length;
    const indivCount = accList.filter((a) => a.account_type === 'Individual').length;
    const repeatCount = accList.filter((a) => (a.order_count || 0) >= 2).length;
    const rentedCustomers = accList.filter((a) => (a.order_count || 0) >= 1).length;
    const atRiskOrDormant = accList.filter((a) => a.tier === 'At-Risk' || a.tier === 'Dormant').length;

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
      hasData: validOrders.length > 0 || enrichedAssets.length > 0 || accList.length > 0,
      summary: {
        totalAccounts: accList.length,
        b2bCount,
        indivCount,
        totalOrders: validOrders.length,
        activeOrders,
        completedOrders,
        totalUnitRentals,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        activeRevenue: Math.round(activeRevenue * 100) / 100,
        paidAmount: Math.round(totalPaid * 100) / 100,
        openBalance: Math.round(openBalance * 100) / 100,
        avgOrderValue: validOrders.length > 0 ? Math.round((totalRevenue / validOrders.length) * 100) / 100 : 0,
        repeatRatePct: rentedCustomers ? Math.round((repeatCount / rentedCustomers) * 100) : 0,
        atRiskOrDormant,
        syncedAssets: totalAssets,
        assetsOnRent,
        assetsAvailable,
        assetsMaintenance,
        activeFleet,
        liveUtilizationPct,
        grossUtilizationPct,
        assetsMatched: enrichedAssets.filter((a) => a.matched_equipment_id).length,
        weeksCovered,
        earliestOrderDate,
        latestOrderDate,
        avgWeeklyRevenue,
        avgWeeklyOrders,
        avgWeeklyUnits,
        currentWeekRevenue: latestWk ? latestWk.revenue : 0,
        prevWeekRevenue: prevWk ? prevWk.revenue : 0,
        wowRevenuePct,
        lastSyncAt: lastSyncRow?.value || ''
      },
      weeklyStats,
      unitTypeStats,
      branchStats,
      repStats,
      topMachines,
      revenueSankey: {
        revenueLinks: [...toLinks(custRev01, 'seg', 'tier'), ...toLinks(custRev12, 'tier', 'ord')],
        orderLinks: [...toLinks(custCnt01, 'seg', 'tier'), ...toLinks(custCnt12, 'tier', 'ord')]
      },
      unitTypeSankey: {
        revenueLinks: [...toLinks(utRev01, 'seg', 'ut'), ...toLinks(utRev12, 'ut', 'ord')],
        rentalLinks: [...toLinks(utCnt01, 'seg', 'ut'), ...toLinks(utCnt12, 'ut', 'ord')]
      },
      fleetUtilizationSankey: {
        links: [
          ...toLinks(fleetUtil01, 'br', 'seg'),
          ...toLinks(fleetUtil12, 'seg', 'ut'),
          ...toLinks(fleetUtil23, 'ut', 'st')
        ]
      },
      monthlyRevenue: Array.from(monthlyMap.values())
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-12),
      topAccounts
    };
  } catch (err) {
    console.error('buildCrmAnalyticsPayload error:', err);
    return {
      hasData: false,
      summary: null,
      weeklyStats: [],
      unitTypeStats: [],
      branchStats: [],
      repStats: [],
      topMachines: [],
      revenueSankey: { revenueLinks: [], orderLinks: [] },
      unitTypeSankey: { revenueLinks: [], rentalLinks: [] },
      fleetUtilizationSankey: { links: [] },
      monthlyRevenue: [],
      topAccounts: []
    };
  }
}
