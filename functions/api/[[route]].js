/**
 * Cloudflare Pages Functions API Router (`functions/api/[[route]].js`)
 * Handles all `/api/*` endpoints using Cloudflare D1 (`env.DB`) and optional
 * email notifications via Resend (`env.RESEND_API_KEY`).
 *
 * Security controls:
 * - Origin-restricted CORS (no wildcard `*`)
 * - HttpOnly, Secure, SameSite=Strict HMAC-SHA256 admin session cookies (8h TTL)
 * - CSRF Origin + X-Requested-With validation on all admin mutations
 * - D1-backed SHA-256 IP rate limiting on lead submission & login endpoints
 * - Strict input validation, size caps, URL/MIME allowlists, and email HTML escaping
 */

import {
  getEzrConfig,
  ensureCrmTables,
  testEzrConnection,
  syncEzrResourceChunk,
  buildCrmAnalyticsPayload
} from '../../lib/ezrentout.js';

const ALLOWED_ORIGINS = new Set([
  'https://merbuild.com',
  'https://www.merbuild.com',
  'https://maine-equipment-rentals.pages.dev',
  'https://maineequipmentrentals.com',
  'https://www.maineequipmentrentals.com'
]);

const DEFAULT_ALLOWED_ADMIN_EMAILS = [
  'reid@sr1companies.com',
  'frank@sr1companies.com',
  'kayla@sr1companies.com',
  'emily@sr1companies.com',
  'jessica@sr1companies.com',
  'garrett@maineequipmentrentals.com',
  'russ@maineequipmentrentals.com',
  'ben@maineequipmentrentals.com',
  'reese@maineequipmentrentals.com',
  'dave@maineequipmentrentals.com',
  'david@maineequipmentrentals.com',
  'deagan@maineequipmentrentals.com',
  'emily@maineequipmentrentals.com',
  'jon@maineequipmentrentals.com',
  'jordan@maineequipmentrentals.com',
  'river@maineequipmentrentals.com',
  'tyler@maineequipmentrentals.com'
];

const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours
const ALLOWED_LEAD_TYPES = new Set([
  'contact',
  'quote',
  'availability',
  'reservation',
  'careers',
  'privacy',
  'rental'
]);
const ALLOWED_LEAD_STATUSES = new Set(['New', 'Contacted', 'Quoted', 'Booked', 'Archived']);
const ALLOWED_EQUIPMENT_STATUSES = new Set(['Available', 'On Rent', 'Maintenance', 'Sold', 'Unavailable']);

function normalizeEquipmentStatus(raw) {
  const cleaned = cleanSingleLine(raw || 'Available', 40);
  if (cleaned === 'Out on Rent') return 'On Rent';
  return ALLOWED_EQUIPMENT_STATUSES.has(cleaned) ? cleaned : 'Available';
}

const ALLOWED_ANALYTICS_EVENTS = new Set([
  'pageview',
  'category_click',
  'unit_view',
  'search',
  'phone_click',
  'price_sheet_click',
  'lead_open',
  'lead_submit',
  'brand_click'
]);
const ALLOWED_REFERRER_SOURCES = new Set([
  'Direct',
  'Google Organic',
  'Google Paid',
  'Meta/FB Organic',
  'Meta/FB Paid',
  'Website Referral',
  'SR1 Companies',
  'Bing/Yahoo',
  'Email / SMS',
  'Other Social'
]);
const LEGACY_REFERRER_MAP = {
  'Google': 'Google Organic',
  'Facebook': 'Meta/FB Organic',
  'Instagram': 'Meta/FB Organic',
  'Referral': 'Website Referral'
};
const ALLOWED_DEVICE_TYPES = new Set(['Desktop', 'Mobile', 'Tablet']);

function normalizeReferrerSource(raw) {
  const s = cleanSingleLine(raw || 'Direct', 40);
  if (ALLOWED_REFERRER_SOURCES.has(s)) return s;
  if (LEGACY_REFERRER_MAP[s]) return LEGACY_REFERRER_MAP[s];
  return 'Direct';
}

function sanitizeReferrerDomain(raw) {
  let s = cleanSingleLine(raw || '', 120).toLowerCase();
  if (!s) return null;
  s = s.replace(/^https?:\/\//, '').split('/')[0].split('?')[0].split('#')[0].split(':')[0];
  s = s.replace(/^www\./, '');
  if (!s || !/^[a-z0-9.-]{2,120}$/.test(s) || !s.includes('.')) return null;
  return s;
}

function getTrafficChannelGroup(source) {
  switch (source) {
    case 'Direct':
      return 'Direct Entry';
    case 'Google Paid':
    case 'Meta/FB Paid':
      return 'Paid Ads';
    case 'Google Organic':
    case 'Bing/Yahoo':
      return 'Organic Search';
    case 'Meta/FB Organic':
    case 'Other Social':
      return 'Organic Social';
    case 'SR1 Companies':
    case 'Website Referral':
      return 'Referrals';
    case 'Email / SMS':
      return 'Email & SMS';
    default:
      return 'Direct Entry';
  }
}

async function ensureAnalyticsTable(db) {
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS analytics_events (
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
      )
    `)
    .run();
}

function classifyLandingBucket(path) {
  const p = String(path || '/').toLowerCase();
  if (p === '/' || p === '') return 'Homepage';
  if (p.startsWith('/inventory/')) return 'Equipment Detail';
  if (p.startsWith('/inventory')) return 'Inventory Catalog';
  if (p.startsWith('/price-sheet')) return 'Price Sheet';
  if (p.startsWith('/locations')) return 'Locations & Hours';
  if (p.startsWith('/contact') || p.startsWith('/reserve') || p.startsWith('/about')) return 'Contact & Info';
  return 'Other Pages';
}

function buildAnalyticsPayload(events, range) {
  const summary = {
    totalEvents: events.length,
    pageviews: 0,
    uniqueSessions: 0,
    unitViews: 0,
    categoryClicks: 0,
    searches: 0,
    phoneClicks: 0,
    manchesterCalls: 0,
    hermonCalls: 0,
    priceSheetClicks: 0,
    leadOpens: 0,
    leadSubmits: 0,
    brandClicks: 0,
    highIntentActions: 0
  };

  const sessionMap = new Map();
  const dailyMap = new Map();
  const catClicks = new Map();
  const unitViews = new Map();
  const searchCounts = new Map();
  const pageViews = new Map();
  const deviceSessions = new Map();

  // Build continuous daily axis
  const rangeDays = range === '7d' ? 7 : range === '90d' ? 90 : range === 'all' ? 30 : 30;
  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);
  const makeDailyBucket = (iso) => ({
    date: iso,
    pageviews: 0,
    sessions: new Set(),
    actions: 0,
    chDirect: new Set(),
    chGoogleOrganic: new Set(),
    chGooglePaid: new Set(),
    chMetaPaid: new Set(),
    chMetaOrganic: new Set(),
    chReferral: new Set(),
    chOther: new Set()
  });
  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = new Date(todayUtc.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    dailyMap.set(iso, makeDailyBucket(iso));
  }

  for (const ev of events) {
    const sid = ev.session_id || 'anon';
    const normSource = normalizeReferrerSource(ev.referrer_source);
    const normDomain = sanitizeReferrerDomain(ev.referrer_domain || '');
    const normUtmSource = cleanSingleLine(ev.utm_source || '', 80).toLowerCase() || '';
    const normUtmMedium = cleanSingleLine(ev.utm_medium || '', 80).toLowerCase() || '';
    const normUtmCampaign = cleanSingleLine(ev.utm_campaign || '', 120) || '';

    let sess = sessionMap.get(sid);
    if (!sess) {
      sess = {
        source: normSource,
        domain: normDomain || '',
        utmSource: normUtmSource,
        utmMedium: normUtmMedium,
        utmCampaign: normUtmCampaign,
        device: ALLOWED_DEVICE_TYPES.has(ev.device_type) ? ev.device_type : 'Desktop',
        landing: null,
        category: null,
        pageviews: 0,
        unitViews: 0,
        phoneClicks: 0,
        priceSheetClicks: 0,
        leadOpens: 0,
        leadSubmits: 0,
        highIntent: false,
        converted: false,
        outcomeRank: 0,
        outcome: 'Catalog Browse'
      };
      sessionMap.set(sid, sess);
      deviceSessions.set(sess.device, (deviceSessions.get(sess.device) || 0) + 1);
    } else {
      // Upgrade session attribution if a later event in the same session has a non-Direct campaign/referrer
      if (sess.source === 'Direct' && normSource !== 'Direct') {
        sess.source = normSource;
      }
      if (!sess.domain && normDomain) sess.domain = normDomain;
      if (!sess.utmSource && normUtmSource) sess.utmSource = normUtmSource;
      if (!sess.utmMedium && normUtmMedium) sess.utmMedium = normUtmMedium;
      if (!sess.utmCampaign && normUtmCampaign) sess.utmCampaign = normUtmCampaign;
    }

    const dayKey = String(ev.created_at || '').slice(0, 10);
    if (dayKey) {
      if (!dailyMap.has(dayKey) && range === 'all') {
        dailyMap.set(dayKey, makeDailyBucket(dayKey));
      }
      const bucket = dailyMap.get(dayKey);
      if (bucket) {
        bucket.sessions.add(sid);
        if (sess.source === 'Direct') bucket.chDirect.add(sid);
        else if (sess.source === 'Google Organic') bucket.chGoogleOrganic.add(sid);
        else if (sess.source === 'Google Paid') bucket.chGooglePaid.add(sid);
        else if (sess.source === 'Meta/FB Paid') bucket.chMetaPaid.add(sid);
        else if (sess.source === 'Meta/FB Organic') bucket.chMetaOrganic.add(sid);
        else if (sess.source === 'Website Referral' || sess.source === 'SR1 Companies') bucket.chReferral.add(sid);
        else bucket.chOther.add(sid);

        if (ev.event_type === 'pageview') bucket.pageviews += 1;
        if (
          ev.event_type === 'unit_view' ||
          ev.event_type === 'phone_click' ||
          ev.event_type === 'price_sheet_click' ||
          ev.event_type === 'lead_open' ||
          ev.event_type === 'lead_submit'
        ) {
          bucket.actions += 1;
        }
      }
    }

    if (!sess.landing && ev.path) {
      sess.landing = classifyLandingBucket(ev.path);
    }
    if (!sess.category && ev.category) {
      sess.category = ev.category;
    }

    const promoteOutcome = (rank, label) => {
      if (rank > sess.outcomeRank) {
        sess.outcomeRank = rank;
        sess.outcome = label;
      }
    };

    switch (ev.event_type) {
      case 'pageview': {
        summary.pageviews += 1;
        sess.pageviews += 1;
        const normPath = (ev.path || '/').split('?')[0] || '/';
        pageViews.set(normPath, (pageViews.get(normPath) || 0) + 1);
        break;
      }
      case 'category_click': {
        summary.categoryClicks += 1;
        if (ev.category) {
          catClicks.set(ev.category, (catClicks.get(ev.category) || 0) + 1);
          if (!sess.category) sess.category = ev.category;
        }
        break;
      }
      case 'unit_view': {
        summary.unitViews += 1;
        summary.highIntentActions += 1;
        sess.unitViews += 1;
        sess.highIntent = true;
        promoteOutcome(1, 'Unit Deep Dive');
        if (ev.equipment_id) {
          const prev = unitViews.get(ev.equipment_id) || {
            equipment_id: ev.equipment_id,
            title: ev.equipment_title || `Unit #${ev.equipment_id}`,
            category: ev.category || 'Equipment',
            views: 0
          };
          prev.views += 1;
          unitViews.set(ev.equipment_id, prev);
        }
        if (ev.category) sess.category = ev.category;
        break;
      }
      case 'search': {
        summary.searches += 1;
        const term = cleanSingleLine(ev.label || '', 80).toLowerCase();
        if (term) searchCounts.set(term, (searchCounts.get(term) || 0) + 1);
        break;
      }
      case 'brand_click': {
        summary.brandClicks += 1;
        break;
      }
      case 'price_sheet_click': {
        summary.priceSheetClicks += 1;
        summary.highIntentActions += 1;
        sess.priceSheetClicks += 1;
        sess.highIntent = true;
        promoteOutcome(2, 'Price Sheet PDF');
        break;
      }
      case 'phone_click': {
        summary.phoneClicks += 1;
        summary.highIntentActions += 1;
        sess.phoneClicks += 1;
        sess.highIntent = true;
        sess.converted = true;
        const lbl = String(ev.label || '').toLowerCase();
        if (lbl.includes('hermon') || lbl.includes('605')) {
          summary.hermonCalls += 1;
        } else {
          summary.manchesterCalls += 1;
        }
        promoteOutcome(4, 'Phone Call Click');
        break;
      }
      case 'lead_open': {
        summary.leadOpens += 1;
        summary.highIntentActions += 1;
        sess.leadOpens += 1;
        sess.highIntent = true;
        promoteOutcome(3, 'Availability Form');
        break;
      }
      case 'lead_submit': {
        summary.leadSubmits += 1;
        summary.highIntentActions += 1;
        sess.leadSubmits += 1;
        sess.highIntent = true;
        sess.converted = true;
        promoteOutcome(5, 'Lead Submitted');
        break;
      }
      default:
        break;
    }
  }

  summary.uniqueSessions = sessionMap.size;
  const totalSessionsBase = Math.max(1, sessionMap.size);

  // Aggregate per-channel Traffic Source performance, Referring Domains, and UTM Campaigns
  const sourceStatsMap = new Map();
  const domainStatsMap = new Map();
  const campaignStatsMap = new Map();

  for (const s of sessionMap.values()) {
    const src = s.source || 'Direct';
    let st = sourceStatsMap.get(src);
    if (!st) {
      st = {
        source: src,
        channelGroup: getTrafficChannelGroup(src),
        sessions: 0,
        pageviews: 0,
        unitViews: 0,
        phoneClicks: 0,
        priceSheetClicks: 0,
        leadOpens: 0,
        leadSubmits: 0,
        highIntentSessions: 0,
        convertedSessions: 0
      };
      sourceStatsMap.set(src, st);
    }
    st.sessions += 1;
    st.pageviews += s.pageviews;
    st.unitViews += s.unitViews;
    st.phoneClicks += s.phoneClicks;
    st.priceSheetClicks += s.priceSheetClicks;
    st.leadOpens += s.leadOpens;
    st.leadSubmits += s.leadSubmits;
    if (s.highIntent) st.highIntentSessions += 1;
    if (s.converted) st.convertedSessions += 1;

    if (s.domain) {
      const dKey = s.domain;
      let dm = domainStatsMap.get(dKey);
      if (!dm) {
        dm = {
          domain: dKey,
          source: src,
          sessions: 0,
          highIntentSessions: 0,
          phoneClicks: 0,
          leadSubmits: 0
        };
        domainStatsMap.set(dKey, dm);
      }
      dm.sessions += 1;
      if (s.highIntent) dm.highIntentSessions += 1;
      dm.phoneClicks += s.phoneClicks;
      dm.leadSubmits += s.leadSubmits;
    }

    if (s.utmCampaign) {
      const cKey = `${s.utmCampaign}|||${src}`;
      let cm = campaignStatsMap.get(cKey);
      if (!cm) {
        cm = {
          campaign: s.utmCampaign,
          source: src,
          utmSource: s.utmSource || '',
          utmMedium: s.utmMedium || '',
          sessions: 0,
          highIntentSessions: 0,
          phoneClicks: 0,
          leadSubmits: 0,
          convertedSessions: 0
        };
        campaignStatsMap.set(cKey, cm);
      }
      cm.sessions += 1;
      if (s.highIntent) cm.highIntentSessions += 1;
      cm.phoneClicks += s.phoneClicks;
      cm.leadSubmits += s.leadSubmits;
      if (s.converted) cm.convertedSessions += 1;
    }
  }

  const trafficSources = Array.from(sourceStatsMap.values())
    .map((st) => ({
      ...st,
      sharePct: Number(((st.sessions / totalSessionsBase) * 100).toFixed(1)),
      pagesPerSession: Number((st.pageviews / Math.max(1, st.sessions)).toFixed(1)),
      intentRatePct: Number(((st.highIntentSessions / Math.max(1, st.sessions)) * 100).toFixed(1)),
      conversionRatePct: Number(((st.convertedSessions / Math.max(1, st.sessions)) * 100).toFixed(1))
    }))
    .sort((a, b) => b.sessions - a.sessions);

  const topReferrerDomains = Array.from(domainStatsMap.values())
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 15);

  const topCampaigns = Array.from(campaignStatsMap.values())
    .map((cm) => ({
      ...cm,
      conversionRatePct: Number(((cm.convertedSessions / Math.max(1, cm.sessions)) * 100).toFixed(1))
    }))
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 15);

  // Build 4-stage visitor journey Sankey links from real sessions
  const catSessionCounts = new Map();
  for (const s of sessionMap.values()) {
    const c = s.category || 'General Browse';
    catSessionCounts.set(c, (catSessionCounts.get(c) || 0) + 1);
  }
  const topFocusCats = new Set(
    Array.from(catSessionCounts.entries())
      .filter(([k]) => k !== 'General Browse')
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k]) => k)
  );

  // Build top sub-sources (campaign or referring domain) for Channel Attribution Sankey
  const subSourceCounts = new Map();
  const getSessionSubSource = (s) => {
    if (s.utmCampaign) return `Camp: ${s.utmCampaign.slice(0, 22)}`;
    if (s.domain) return s.domain;
    if (s.source === 'Direct') return 'Direct URL / Bookmark';
    return s.source;
  };
  for (const s of sessionMap.values()) {
    const sub = getSessionSubSource(s);
    subSourceCounts.set(sub, (subSourceCounts.get(sub) || 0) + 1);
  }
  const topSubSources = new Set(
    Array.from(subSourceCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k]) => k)
  );

  const flow01 = new Map();
  const flow12 = new Map();
  const flow23 = new Map();
  const srcFlow01 = new Map();
  const srcFlow12 = new Map();
  const srcFlow23 = new Map();
  const bump = (map, a, b) => {
    const key = `${a}|||${b}`;
    map.set(key, (map.get(key) || 0) + 1);
  };

  for (const s of sessionMap.values()) {
    const src = s.source;
    const grp = getTrafficChannelGroup(src);
    const rawSub = getSessionSubSource(s);
    const sub = topSubSources.has(rawSub) ? rawSub : 'Other Domains / Campaigns';
    const land = s.landing || 'Homepage';
    const focus = !s.category ? 'General Browse' : (topFocusCats.has(s.category) ? s.category : 'Other Equipment');
    const out = s.outcome;

    bump(flow01, src, land);
    bump(flow12, land, focus);
    bump(flow23, focus, out);

    bump(srcFlow01, grp, src);
    bump(srcFlow12, src, sub);
    bump(srcFlow23, sub, out);
  }

  const toLinks = (map, srcPrefix, tgtPrefix) =>
    Array.from(map.entries()).map(([k, value]) => {
      const [a, b] = k.split('|||');
      return { source: `${srcPrefix}:${a}`, target: `${tgtPrefix}:${b}`, sourceLabel: a, targetLabel: b, value };
    });

  const dailySeries = Array.from(dailyMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-90)
    .map((d) => ({
      date: d.date,
      pageviews: d.pageviews,
      sessions: d.sessions.size,
      actions: d.actions,
      channels: {
        direct: d.chDirect.size,
        googleOrganic: d.chGoogleOrganic.size,
        googlePaid: d.chGooglePaid.size,
        metaPaid: d.chMetaPaid.size,
        metaOrganic: d.chMetaOrganic.size,
        referral: d.chReferral.size,
        other: d.chOther.size
      }
    }));

  return {
    range,
    generatedAt: new Date().toISOString(),
    summary,
    dailySeries,
    trafficSources,
    topReferrerDomains,
    topCampaigns,
    referrers: trafficSources.map((t) => ({ source: t.source, sessions: t.sessions })),
    devices: Array.from(deviceSessions.entries())
      .map(([device, sessions]) => ({ device, sessions }))
      .sort((a, b) => b.sessions - a.sessions),
    topCategories: Array.from(catClicks.entries())
      .map(([category, clicks]) => ({ category, clicks }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 12),
    topUnits: Array.from(unitViews.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, 12),
    topSearches: Array.from(searchCounts.entries())
      .map(([query, count]) => ({ query, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12),
    topPages: Array.from(pageViews.entries())
      .map(([path, views]) => ({ path, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 12),
    journeySankey: {
      sessions: sessionMap.size,
      links: [
        ...toLinks(flow01, 'src', 'land'),
        ...toLinks(flow12, 'land', 'focus'),
        ...toLinks(flow23, 'focus', 'out')
      ]
    },
    sourceDetailSankey: {
      sessions: sessionMap.size,
      links: [
        ...toLinks(srcFlow01, 'grp', 'src'),
        ...toLinks(srcFlow12, 'src', 'sub'),
        ...toLinks(srcFlow23, 'sub', 'out')
      ]
    }
  };
}

const ALLOWED_RESUME_PREFIXES = [
  'data:application/pdf;base64,',
  'data:application/msword;base64,',
  'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,',
  'data:text/plain;base64,'
];
const MAX_JSON_BYTES = 64 * 1024; // 64 KB for regular API requests
const MAX_LEAD_BYTES = 2.5 * 1024 * 1024; // 2.5 MB for leads with optional resume
const MAX_RESUME_DATA_CHARS = 2.1 * 1024 * 1024; // ~1.5 MB binary file in base64

function isTrustedOrigin(origin, requestUrl) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const reqUrlObj = new URL(requestUrl);
    if (origin === reqUrlObj.origin) return true;
    const parsed = new URL(origin);
    const reqIsLocal =
      reqUrlObj.hostname === '127.0.0.1' || reqUrlObj.hostname === 'localhost';
    if (
      reqIsLocal &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')
    ) {
      return true;
    }
    if (
      reqUrlObj.hostname.endsWith('.maine-equipment-rentals.pages.dev') &&
      parsed.protocol === 'https:' &&
      parsed.hostname.endsWith('.maine-equipment-rentals.pages.dev')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function buildSecurityHeaders(request, { noStore = false, extraHeaders = {} } = {}) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'Vary': 'Origin',
    ...extraHeaders
  };

  if (noStore) {
    headers['Cache-Control'] = 'no-store, private';
    headers['Pragma'] = 'no-cache';
    headers['Cross-Origin-Resource-Policy'] = 'same-origin';
  }

  if (origin && isTrustedOrigin(origin, request.url)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, X-Requested-With';
  }

  return headers;
}

function jsonResponse(request, data, status = 200, opts = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: buildSecurityHeaders(request, opts)
  });
}

function cleanStr(val, maxLen = 500) {
  if (val === undefined || val === null) return '';
  return String(val).replace(/\0/g, '').trim().slice(0, maxLen);
}

function cleanSingleLine(val, maxLen = 200) {
  return cleanStr(val, maxLen).replace(/[\r\n]+/g, ' ').trim();
}

function escapeEmailHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

function sanitizeImageUrl(raw, fallback = '/images/categories/cta1.svg') {
  const val = cleanStr(raw, 500);
  if (!val) return fallback;
  if (val.startsWith('/') && !val.startsWith('//') && !/[\r\n\\]/.test(val)) return val;
  try {
    const u = new URL(val);
    if (u.protocol === 'https:') {
      return u.toString();
    }
  } catch {
    // fall through
  }
  return fallback;
}

function sanitizeFilename(raw) {
  const base = cleanSingleLine(raw, 120)
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/^\.+/, '');
  return base || 'resume';
}

function parsePositiveInt(val) {
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseNum(val) {
  if (val === undefined || val === null || val === '') return null;
  const cleaned = String(val).replace(/[,$]/g, '').trim();
  const n = Number(cleaned);
  return Number.isNaN(n) || !Number.isFinite(n) ? null : n;
}

const MAX_R2_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB high-res photos when Cloudflare R2 is bound
const MAX_D1_PHOTO_BYTES = 650 * 1024; // 650 KB binary (~867 KB base64) safe under D1 1 MB limit
const MAX_PHOTOS_PER_UNIT = 20;

async function ensureEquipmentPhotosTable(db) {
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS equipment_photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        equipment_id INTEGER NOT NULL,
        storage_type TEXT NOT NULL DEFAULT 'd1',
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
      )
    `)
    .run();
  await db
    .prepare('CREATE INDEX IF NOT EXISTS idx_equipment_photos_eq ON equipment_photos(equipment_id, sort_order, id)')
    .run();
}

function detectImageMimeFromBytes(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function mimeToExt(mime) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

function uint8ToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildPhotoPublicUrl(row) {
  if (row.storage_type === 'url') {
    return sanitizeImageUrl(row.url);
  }
  const version = encodeURIComponent(row.updated_at || '1');
  return `/api/equipment-photo/${row.id}?v=${version}`;
}

function formatPhotoRow(row) {
  return {
    id: row.id,
    equipment_id: row.equipment_id,
    url: buildPhotoPublicUrl(row),
    caption: row.caption || '',
    sort_order: Number(row.sort_order || 0),
    is_primary: Boolean(row.is_primary),
    width: row.width || null,
    height: row.height || null,
    file_size: Number(row.file_size || 0),
    storage_type: row.storage_type || 'd1',
    content_type: row.content_type || 'image/jpeg',
    updated_at: row.updated_at || null
  };
}

async function getUnitPhotos(db, eqId) {
  await ensureEquipmentPhotosTable(db);
  const { results } = await db
    .prepare(`
      SELECT id, equipment_id, storage_type, url, content_type, caption,
             sort_order, is_primary, width, height, file_size, updated_at
      FROM equipment_photos
      WHERE equipment_id = ?
      ORDER BY is_primary DESC, sort_order ASC, id ASC
    `)
    .bind(eqId)
    .all();
  return (results || []).map(formatPhotoRow);
}

async function syncEquipmentCoverPhoto(db, eqId) {
  const { results } = await db
    .prepare(`
      SELECT id, storage_type, url, updated_at, is_primary, sort_order
      FROM equipment_photos
      WHERE equipment_id = ?
      ORDER BY is_primary DESC, sort_order ASC, id ASC
    `)
    .bind(eqId)
    .all();
  const rows = results || [];
  if (rows.length > 0) {
    const primary = rows[0];
    if (!primary.is_primary) {
      await db.prepare('UPDATE equipment_photos SET is_primary = 0 WHERE equipment_id = ?').bind(eqId).run();
      await db.prepare('UPDATE equipment_photos SET is_primary = 1 WHERE id = ?').bind(primary.id).run();
    }
    const coverUrl = buildPhotoPublicUrl(primary);
    await db
      .prepare("UPDATE equipment SET image_url = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(coverUrl, eqId)
      .run();
    return coverUrl;
  }

  const eq = await db.prepare('SELECT image_url FROM equipment WHERE id = ?').bind(eqId).first();
  if (eq && eq.image_url && String(eq.image_url).startsWith('/api/equipment-photo/')) {
    const fallback = '/images/categories/cta1.svg';
    await db
      .prepare("UPDATE equipment SET image_url = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(fallback, eqId)
      .run();
    return fallback;
  }
  return eq ? eq.image_url : '/images/categories/cta1.svg';
}

async function deleteR2ObjectSafe(env, r2Key) {
  if (!env.MEDIA || !r2Key) return;
  try {
    await env.MEDIA.delete(r2Key);
  } catch (err) {
    console.error('R2 delete warning:', err);
  }
}

async function readJsonBody(request, maxBytes = MAX_JSON_BYTES) {
  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (contentLength > maxBytes) {
    return { error: 'Request payload is too large.', status: 413 };
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    return { error: 'Request payload is too large.', status: 413 };
  }
  if (!text.trim()) {
    return { data: {} };
  }
  try {
    const parsed = JSON.parse(text);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: 'Invalid JSON payload.', status: 400 };
    }
    return { data: parsed };
  } catch {
    return { error: 'Malformed JSON body.', status: 400 };
  }
}

function parseAllowedEmails(raw) {
  if (!raw) return [];
  const items = String(raw)
    .split(/[\n,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => isValidEmail(e));
  return Array.from(new Set(items));
}

async function getSetting(db, key, fallback = '') {
  try {
    const row = await db.prepare('SELECT value FROM site_settings WHERE key = ?').bind(key).first();
    return row ? row.value : fallback;
  } catch {
    return fallback;
  }
}

async function getAllowedAdminEmails(db) {
  const stored = await getSetting(db, 'admin_allowed_emails', '');
  const parsed = parseAllowedEmails(stored);
  return parsed.length > 0 ? parsed : DEFAULT_ALLOWED_ADMIN_EMAILS;
}

function base64UrlEncode(bytes) {
  let binary = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256Hex(input) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function checkRateLimit(db, request, scope, maxRequests, windowSeconds) {
  try {
    await db
      .prepare(`
        CREATE TABLE IF NOT EXISTS rate_limits (
          bucket TEXT PRIMARY KEY,
          count INTEGER NOT NULL DEFAULT 0,
          reset_at INTEGER NOT NULL
        )
      `)
      .run();

    const ip =
      request.headers.get('CF-Connecting-IP') ||
      request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
      'unknown';
    const ipHash = (await sha256Hex(`${scope}:${ip}`)).slice(0, 32);
    const bucket = `${scope}:${ipHash}`;
    const now = Math.floor(Date.now() / 1000);

    const existing = await db
      .prepare('SELECT count, reset_at FROM rate_limits WHERE bucket = ?')
      .bind(bucket)
      .first();

    if (!existing || existing.reset_at <= now) {
      await db
        .prepare(`
          INSERT INTO rate_limits (bucket, count, reset_at)
          VALUES (?, 1, ?)
          ON CONFLICT(bucket) DO UPDATE SET count = 1, reset_at = excluded.reset_at
        `)
        .bind(bucket, now + windowSeconds)
        .run();
      return { allowed: true, retryAfter: 0 };
    }

    if (existing.count >= maxRequests) {
      return { allowed: false, retryAfter: Math.max(1, existing.reset_at - now) };
    }

    await db
      .prepare('UPDATE rate_limits SET count = count + 1 WHERE bucket = ?')
      .bind(bucket)
      .run();
    return { allowed: true, retryAfter: 0 };
  } catch (err) {
    console.error('Rate limit check error:', err);
    return { allowed: true, retryAfter: 0 };
  }
}

async function getSessionSecret(env, db) {
  if (env.ADMIN_SESSION_SECRET) return env.ADMIN_SESSION_SECRET;
  const existing = await getSetting(db, 'admin_session_secret', '');
  if (existing) return existing;
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const generated = base64UrlEncode(randomBytes);
  try {
    await db
      .prepare(`
        INSERT INTO site_settings (key, value, updated_at)
        VALUES ('admin_session_secret', ?, datetime('now'))
        ON CONFLICT(key) DO NOTHING
      `)
      .bind(generated)
      .run();
  } catch {
    // ignore
  }
  return (await getSetting(db, 'admin_session_secret', '')) || generated;
}

async function importHmacKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function getSessionCookieName(request) {
  try {
    return new URL(request.url).protocol === 'https:' ? '__Host-mer_admin' : 'mer_admin';
  } catch {
    return '__Host-mer_admin';
  }
}

function buildSessionCookieHeader(request, token, maxAgeSeconds) {
  const isHttps = (() => {
    try {
      return new URL(request.url).protocol === 'https:';
    } catch {
      return true;
    }
  })();
  const name = getSessionCookieName(request);
  const parts = [
    `${name}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

async function signAdminSession(user, env, db) {
  const secret = await getSessionSecret(env, db);
  const key = await importHmacKey(secret);
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    email: user.email,
    name: user.name || user.email,
    picture: user.picture || '',
    iat: now,
    exp: now + SESSION_TTL_SECONDS
  };
  const payloadB64 = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${base64UrlEncode(sig)}`;
}

async function verifyAdminSession(request, env, db) {
  const cookies = parseCookies(request.headers.get('Cookie') || '');
  const cookieName = getSessionCookieName(request);
  const token = cookies[cookieName] || '';
  if (!token || !token.includes('.')) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;

  try {
    const secret = await getSessionSecret(env, db);
    const key = await importHmacKey(secret);
    const sigBytes = base64UrlDecode(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(payloadB64)
    );
    if (!valid) return null;

    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(payloadB64)));
    const now = Math.floor(Date.now() / 1000);
    if (!payload.email || !payload.exp || payload.exp < now) return null;

    const allowed = await getAllowedAdminEmails(db);
    if (!allowed.includes(String(payload.email).toLowerCase())) return null;

    return {
      email: String(payload.email).toLowerCase(),
      name: payload.name || payload.email,
      picture: payload.picture || ''
    };
  } catch {
    return null;
  }
}

function verifyCsrfHeaders(request) {
  const secFetchSite = (request.headers.get('Sec-Fetch-Site') || '').toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site' && secFetchSite !== 'none') {
    return false;
  }
  const origin = request.headers.get('Origin') || '';
  if (origin && !isTrustedOrigin(origin, request.url)) {
    return false;
  }
  const requestedWith = request.headers.get('X-Requested-With') || '';
  return requestedWith === 'MER-Admin';
}

async function verifyGoogleIdToken(credential, expectedClientId) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let res;
  try {
    res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { method: 'GET', redirect: 'manual', signal: controller.signal }
    );
  } catch {
    return { error: 'Could not reach Google authentication service. Please try again.' };
  } finally {
    clearTimeout(timer);
  }
  if (res.status >= 300 && res.status < 400) {
    return { error: 'Unexpected redirect from Google authentication service.' };
  }
  if (!res.ok) {
    return { error: 'Invalid or expired Google sign-in token.' };
  }
  const info = await res.json();
  if (!info.sub || info.aud !== expectedClientId) {
    return { error: 'Google token audience mismatch.' };
  }
  if (info.azp && info.azp !== expectedClientId) {
    return { error: 'Google token authorized party mismatch.' };
  }
  if (info.iss !== 'accounts.google.com' && info.iss !== 'https://accounts.google.com') {
    return { error: 'Invalid Google token issuer.' };
  }
  if (info.email_verified !== true && info.email_verified !== 'true') {
    return { error: 'Your Google account email is not verified.' };
  }
  if (Number(info.exp) * 1000 <= Date.now()) {
    return { error: 'Google sign-in token has expired. Please try again.' };
  }
  return {
    email: String(info.email || '').trim().toLowerCase(),
    name: cleanSingleLine(info.name || info.email || '', 120),
    picture: sanitizeImageUrl(info.picture || '')
  };
}

async function sendLeadNotificationEmail(env, db, lead) {
  if (!env.RESEND_API_KEY) return;
  try {
    const notifyRaw = await getSetting(db, 'notification_email', 'info@maineequipmentrentals.com');
    const recipients = parseAllowedEmails(notifyRaw);
    if (recipients.length === 0) return;

    const subject = cleanSingleLine(
      `[MER Website ${lead.lead_type.toUpperCase()}] ${lead.first_name} ${lead.last_name} (${lead.location_preference || 'Maine'})`,
      180
    );
    const html = `
      <h2>New Website Submission: ${escapeEmailHtml(lead.lead_type.toUpperCase())}</h2>
      <p><strong>Name:</strong> ${escapeEmailHtml(lead.first_name)} ${escapeEmailHtml(lead.last_name)}</p>
      <p><strong>Email:</strong> ${escapeEmailHtml(lead.email)}</p>
      <p><strong>Phone:</strong> ${escapeEmailHtml(lead.phone || 'N/A')}</p>
      <p><strong>Preferred Branch:</strong> ${escapeEmailHtml(lead.location_preference || 'Manchester')}</p>
      ${lead.equipment_title ? `<p><strong>Equipment:</strong> ${escapeEmailHtml(lead.equipment_title)}</p>` : ''}
      ${lead.start_date ? `<p><strong>Requested Dates:</strong> ${escapeEmailHtml(lead.start_date)} to ${escapeEmailHtml(lead.end_date || 'TBD')}</p>` : ''}
      ${lead.delivery_option ? `<p><strong>Pickup / Delivery:</strong> ${escapeEmailHtml(lead.delivery_option)}</p>` : ''}
      ${lead.resume_filename ? `<p><strong>Resume Attached:</strong> ${escapeEmailHtml(lead.resume_filename)}</p>` : ''}
      <p><strong>Comments / Details:</strong><br>${escapeEmailHtml(lead.comments || 'None').replace(/\n/g, '<br>')}</p>
    `;
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: env.NOTIFICATION_FROM_EMAIL || 'Maine Equipment Rentals <notifications@maineequipmentrentals.com>',
        to: recipients,
        reply_to: cleanSingleLine(lead.email, 254),
        subject,
        html
      })
    });
  } catch (err) {
    console.error('Email notification error:', err);
  }
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: buildSecurityHeaders(request, { noStore: true })
    });
  }

  const db = env.DB;
  if (!db) {
    return jsonResponse(request, { error: 'Service temporarily unavailable.' }, 500, { noStore: true });
  }

  const routeParts = Array.isArray(params.route) ? params.route : (params.route ? [params.route] : []);
  const route = routeParts.join('/');

  try {
    // GET /api/equipment (explicit public catalog columns + gallery photo metadata)
    if (route === 'equipment' && method === 'GET') {
      await ensureEquipmentPhotosTable(db);
      const [{ results }, { results: photoRows }] = await Promise.all([
        db
          .prepare(`
            SELECT id, legacy_oid, title, make, model, year, category, subcategory,
                   vehicle_type, condition, stock_number, location, daily_rate,
                   weekend_rate, weekly_rate, monthly_rate, summary_specs, general_info,
                   fuel_type, engine, horsepower, weight, lift_capacity, drive,
                   transmission, displacement, image_url, is_new, is_featured, status
            FROM equipment
            ORDER BY is_featured DESC, id ASC
          `)
          .all(),
        db
          .prepare(`
            SELECT id, equipment_id, storage_type, url, content_type, caption,
                   sort_order, is_primary, width, height, file_size, updated_at
            FROM equipment_photos
            ORDER BY equipment_id ASC, is_primary DESC, sort_order ASC, id ASC
          `)
          .all()
      ]);
      const photosByEq = new Map();
      for (const pRow of photoRows || []) {
        const key = Number(pRow.equipment_id);
        if (!photosByEq.has(key)) photosByEq.set(key, []);
        photosByEq.get(key).push(formatPhotoRow(pRow));
      }
      const items = (results || []).map((item) => {
        const photos = photosByEq.get(Number(item.id)) || [];
        return {
          ...item,
          photos,
          photo_count: photos.length > 0 ? photos.length : (item.image_url ? 1 : 0)
        };
      });
      return jsonResponse(request, { items, equipment: items });
    }

    // GET /api/equipment/:id/photos (public ordered photo gallery for a unit)
    if (routeParts[0] === 'equipment' && routeParts[1] && routeParts[2] === 'photos' && method === 'GET') {
      const eqId = parsePositiveInt(routeParts[1]);
      if (!eqId) {
        return jsonResponse(request, { error: 'Invalid equipment ID.' }, 400);
      }
      const photos = await getUnitPhotos(db, eqId);
      return jsonResponse(request, { ok: true, equipment_id: eqId, photos });
    }

    // GET /api/equipment-photo/:photoId (serves uploaded unit photo from R2 or D1 fallback)
    if (routeParts[0] === 'equipment-photo' && routeParts[1] && method === 'GET') {
      const photoId = parsePositiveInt(routeParts[1]);
      if (!photoId) {
        return jsonResponse(request, { error: 'Invalid photo ID.' }, 400);
      }
      await ensureEquipmentPhotosTable(db);
      const row = await db
        .prepare('SELECT id, storage_type, r2_key, url, content_type, image_data, updated_at FROM equipment_photos WHERE id = ?')
        .bind(photoId)
        .first();
      if (!row) {
        return jsonResponse(request, { error: 'Photo not found.' }, 404);
      }
      if (row.storage_type === 'url') {
        return Response.redirect(sanitizeImageUrl(row.url), 302);
      }
      const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      const mime = allowedMimes.has(row.content_type) ? row.content_type : 'image/jpeg';

      if (row.storage_type === 'r2' && row.r2_key && env.MEDIA) {
        const obj = await env.MEDIA.get(row.r2_key);
        if (!obj) {
          return jsonResponse(request, { error: 'Photo object not found in storage.' }, 404);
        }
        const headers = new Headers();
        headers.set('Content-Type', (obj.httpMetadata && obj.httpMetadata.contentType) || mime);
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        if (obj.httpEtag) headers.set('ETag', obj.httpEtag);
        return new Response(obj.body, { status: 200, headers });
      }

      if (!row.image_data) {
        return jsonResponse(request, { error: 'Photo data unavailable.' }, 404);
      }
      const bytes = base64ToUint8(row.image_data);
      return new Response(bytes, {
        status: 200,
        headers: {
          'Content-Type': mime,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=31536000, immutable'
        }
      });
    }

    // GET /api/settings (public safe settings only)
    if (route === 'settings' && method === 'GET') {
      const { results } = await db
        .prepare("SELECT key, value FROM site_settings WHERE key IN ('manchester_phone', 'hermon_phone', 'notification_email')")
        .all();
      const settings = {};
      for (const row of results || []) {
        settings[row.key] = row.value;
      }
      return jsonResponse(request, { settings });
    }

    // GET /api/category-images (public map of custom homepage category button photos)
    if (route === 'category-images' && method === 'GET') {
      await db
        .prepare(`
          CREATE TABLE IF NOT EXISTS category_images (
            category_id INTEGER PRIMARY KEY,
            content_type TEXT NOT NULL,
            image_data TEXT NOT NULL,
            updated_at TEXT DEFAULT (datetime('now'))
          )
        `)
        .run();
      const { results } = await db
        .prepare('SELECT category_id, content_type, image_data, updated_at FROM category_images')
        .all();
      const images = {};
      for (const row of results || []) {
        const version = encodeURIComponent(row.updated_at || '1');
        if (row.content_type === 'url') {
          images[String(row.category_id)] = {
            url: row.image_data,
            source: 'url',
            updated_at: row.updated_at
          };
        } else {
          images[String(row.category_id)] = {
            url: `/api/category-image/${row.category_id}?v=${version}`,
            source: 'upload',
            updated_at: row.updated_at
          };
        }
      }
      return jsonResponse(request, { images });
    }

    // GET /api/category-image/:id (serves uploaded category photo binary)
    if (routeParts[0] === 'category-image' && routeParts[1] && method === 'GET') {
      const catId = parsePositiveInt(routeParts[1]);
      if (!catId || catId > 50) {
        return jsonResponse(request, { error: 'Invalid category ID.' }, 400);
      }
      const row = await db
        .prepare('SELECT content_type, image_data FROM category_images WHERE category_id = ?')
        .bind(catId)
        .first();
      if (!row) {
        return jsonResponse(request, { error: 'Category image not found.' }, 404);
      }
      if (row.content_type === 'url') {
        return Response.redirect(sanitizeImageUrl(row.image_data), 302);
      }
      const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      const mime = allowedMimes.has(row.content_type) ? row.content_type : 'image/jpeg';
      const binary = atob(row.image_data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Response(bytes, {
        status: 200,
        headers: {
          'Content-Type': mime,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=31536000, immutable'
        }
      });
    }

    // POST /api/analytics/event (lightweight first-party telemetry, rate-limited & allowlisted)
    if (route === 'analytics/event' && method === 'POST') {
      const origin = request.headers.get('Origin') || '';
      if (origin && !isTrustedOrigin(origin, request.url)) {
        return jsonResponse(request, { error: 'Forbidden origin.' }, 403, { noStore: true });
      }

      const limit = await checkRateLimit(db, request, 'analytics', 150, 300);
      if (!limit.allowed) {
        return jsonResponse(request, { ok: false }, 429, { noStore: true });
      }

      const parsed = await readJsonBody(request, 4096);
      if (parsed.error) {
        return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
      }
      const b = parsed.data;
      const eventType = cleanSingleLine(b.event_type || '', 40).toLowerCase();
      if (!ALLOWED_ANALYTICS_EVENTS.has(eventType)) {
        return jsonResponse(request, { error: 'Invalid event type.' }, 400, { noStore: true });
      }

      const path = cleanSingleLine(b.path || '/', 160);
      if (path.toLowerCase().startsWith('/admin')) {
        return jsonResponse(request, { ok: true, ignored: true }, 200, { noStore: true });
      }

      const rawSid = cleanSingleLine(b.session_id || '', 48).replace(/[^A-Za-z0-9_-]/g, '');
      const sessionId = rawSid || 'anon';
      const category = cleanSingleLine(b.category || '', 100) || null;
      const equipmentId = parsePositiveInt(b.equipment_id);
      const equipmentTitle = cleanSingleLine(b.equipment_title || '', 160) || null;
      const label = cleanSingleLine(b.label || '', 120) || null;
      const referrerSource = normalizeReferrerSource(b.referrer_source || 'Direct');
      const referrerDomain = sanitizeReferrerDomain(b.referrer_domain || '');
      const utmSource = cleanSingleLine(b.utm_source || '', 80).toLowerCase() || null;
      const utmMedium = cleanSingleLine(b.utm_medium || '', 80).toLowerCase() || null;
      const utmCampaign = cleanSingleLine(b.utm_campaign || '', 120) || null;
      const rawDevice = cleanSingleLine(b.device_type || 'Desktop', 20);
      const deviceType = ALLOWED_DEVICE_TYPES.has(rawDevice) ? rawDevice : 'Desktop';

      await ensureAnalyticsTable(db);
      await db
        .prepare(`
          INSERT INTO analytics_events (
            session_id, event_type, path, category, equipment_id,
            equipment_title, label, referrer_source, referrer_domain,
            utm_source, utm_medium, utm_campaign, device_type
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          sessionId,
          eventType,
          path,
          category,
          equipmentId,
          equipmentTitle,
          label,
          referrerSource,
          referrerDomain,
          utmSource,
          utmMedium,
          utmCampaign,
          deviceType
        )
        .run();

      return jsonResponse(request, { ok: true }, 200, { noStore: true });
    }

    // POST /api/leads (rate-limited + validated + honeypot)
    if (route === 'leads' && method === 'POST') {
      const origin = request.headers.get('Origin') || '';
      if (origin && !isTrustedOrigin(origin, request.url)) {
        return jsonResponse(request, { error: 'Forbidden origin.' }, 403, { noStore: true });
      }

      const limit = await checkRateLimit(db, request, 'leads', 5, 600);
      if (!limit.allowed) {
        return jsonResponse(
          request,
          { error: 'Too many requests. Please wait a few minutes or call 207.621.2160.' },
          429,
          { noStore: true, extraHeaders: { 'Retry-After': String(limit.retryAfter) } }
        );
      }

      const parsed = await readJsonBody(request, MAX_LEAD_BYTES);
      if (parsed.error) {
        return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
      }
      const body = parsed.data;

      // Silent honeypot trap for automated spam bots
      if (cleanStr(body.company_website, 100)) {
        return jsonResponse(request, { ok: true, id: 0, message: 'Inquiry saved.' }, 200, { noStore: true });
      }

      const rawType = cleanSingleLine(body.lead_type || 'contact', 40).toLowerCase();
      const leadType = ALLOWED_LEAD_TYPES.has(rawType) ? rawType : 'contact';
      const resumeData = cleanStr(body.resume_data || '', MAX_RESUME_DATA_CHARS + 10);
      let safeResumeData = '';
      let safeResumeFilename = '';

      if (resumeData) {
        if (resumeData.length > MAX_RESUME_DATA_CHARS) {
          return jsonResponse(
            request,
            { error: 'Resume attachment is too large (max 1.5 MB).' },
            400,
            { noStore: true }
          );
        }
        const allowedPrefix = ALLOWED_RESUME_PREFIXES.find((p) => resumeData.startsWith(p));
        if (!allowedPrefix) {
          return jsonResponse(
            request,
            { error: 'Unsupported resume file type. Please upload PDF, DOC, DOCX, or TXT.' },
            400,
            { noStore: true }
          );
        }
        const b64Part = resumeData.slice(allowedPrefix.length);
        if (!/^[A-Za-z0-9+/=\s]+$/.test(b64Part)) {
          return jsonResponse(request, { error: 'Invalid resume attachment encoding.' }, 400, { noStore: true });
        }
        safeResumeData = resumeData;
        safeResumeFilename = sanitizeFilename(body.resume_filename || 'resume.pdf');
      }

      const lead = {
        lead_type: leadType,
        equipment_id: parsePositiveInt(body.equipment_id),
        equipment_title: cleanSingleLine(body.equipment_title || '', 160),
        first_name: cleanSingleLine(body.first_name || '', 80),
        last_name: cleanSingleLine(body.last_name || '', 80),
        email: cleanSingleLine(body.email || '', 254).toLowerCase(),
        phone: cleanSingleLine(body.phone || '', 40),
        address: cleanSingleLine(body.address || '', 200),
        city: cleanSingleLine(body.city || '', 80),
        state: cleanSingleLine(body.state || '', 40),
        zip: cleanSingleLine(body.zip || '', 20),
        location_preference: cleanSingleLine(body.location_preference || body.preferred_location || 'Manchester', 60),
        start_date: cleanSingleLine(body.start_date || '', 30),
        end_date: cleanSingleLine(body.end_date || '', 30),
        delivery_option: cleanSingleLine(body.delivery_option || 'Customer Pickup', 60),
        license_number: cleanSingleLine(body.license_number || '', 60),
        license_state: cleanSingleLine(body.license_state || '', 30),
        license_expiration: cleanSingleLine(body.license_expiration || '', 30),
        birthday: cleanSingleLine(body.birthday || '', 30),
        career_interests: cleanSingleLine(body.career_interests || '', 240),
        resume_filename: safeResumeFilename,
        resume_data: safeResumeData,
        comments: cleanStr(body.comments || '', 3000),
        newsletter_opt_in: body.newsletter_opt_in ? 1 : 0,
        referrer_source: normalizeReferrerSource(body.referrer_source || 'Direct'),
        referrer_domain: sanitizeReferrerDomain(body.referrer_domain || ''),
        utm_campaign: cleanSingleLine(body.utm_campaign || '', 120) || null
      };

      if (!lead.first_name || !lead.last_name || !lead.email) {
        return jsonResponse(request, { error: 'First name, last name, and email are required.' }, 400, { noStore: true });
      }
      if (!isValidEmail(lead.email)) {
        return jsonResponse(request, { error: 'Please enter a valid email address.' }, 400, { noStore: true });
      }

      const info = await db
        .prepare(`
          INSERT INTO leads (
            lead_type, equipment_id, equipment_title, first_name, last_name,
            email, phone, address, city, state, zip, location_preference,
            start_date, end_date, delivery_option, license_number, license_state,
            license_expiration, birthday, career_interests, resume_filename,
            resume_data, comments, newsletter_opt_in, referrer_source,
            referrer_domain, utm_campaign, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')
        `)
        .bind(
          lead.lead_type,
          lead.equipment_id,
          lead.equipment_title,
          lead.first_name,
          lead.last_name,
          lead.email,
          lead.phone,
          lead.address,
          lead.city,
          lead.state,
          lead.zip,
          lead.location_preference,
          lead.start_date,
          lead.end_date,
          lead.delivery_option,
          lead.license_number,
          lead.license_state,
          lead.license_expiration,
          lead.birthday,
          lead.career_interests,
          lead.resume_filename,
          lead.resume_data,
          lead.comments,
          lead.newsletter_opt_in,
          lead.referrer_source,
          lead.referrer_domain,
          lead.utm_campaign
        )
        .run();

      await sendLeadNotificationEmail(env, db, lead);

      return jsonResponse(
        request,
        {
          ok: true,
          id: info?.meta?.last_row_id || null,
          message: 'Inquiry saved and notification queued.'
        },
        200,
        { noStore: true }
      );
    }

    // GET /api/admin/auth-config (public Google OAuth Client ID for login screen)
    if (route === 'admin/auth-config' && method === 'GET') {
      return jsonResponse(
        request,
        { googleClientId: String(env.GOOGLE_CLIENT_ID || '').trim() },
        200,
        { noStore: true }
      );
    }

    // POST /api/admin/logout (clears HttpOnly session cookie)
    if (route === 'admin/logout' && method === 'POST') {
      if (!verifyCsrfHeaders(request)) {
        return jsonResponse(request, { error: 'Forbidden request.' }, 403, { noStore: true });
      }
      return jsonResponse(
        request,
        { ok: true },
        200,
        {
          noStore: true,
          extraHeaders: { 'Set-Cookie': buildSessionCookieHeader(request, '', 0) }
        }
      );
    }

    // POST /api/admin/google-login
    if (route === 'admin/google-login' && method === 'POST') {
      if (!verifyCsrfHeaders(request)) {
        return jsonResponse(request, { error: 'Forbidden request.' }, 403, { noStore: true });
      }

      const limit = await checkRateLimit(db, request, 'admin_login', 15, 600);
      if (!limit.allowed) {
        return jsonResponse(
          request,
          { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' },
          429,
          { noStore: true, extraHeaders: { 'Retry-After': String(limit.retryAfter) } }
        );
      }

      const expectedClientId = String(env.GOOGLE_CLIENT_ID || '').trim();
      if (!expectedClientId) {
        return jsonResponse(
          request,
          { error: 'Google Sign-In is not configured yet (missing GOOGLE_CLIENT_ID).' },
          503,
          { noStore: true }
        );
      }

      const parsed = await readJsonBody(request, MAX_JSON_BYTES);
      if (parsed.error) {
        return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
      }

      const credential = cleanStr(parsed.data.credential || '', 8192);
      if (!credential) {
        return jsonResponse(request, { error: 'Missing Google sign-in credential.' }, 400, { noStore: true });
      }

      const verified = await verifyGoogleIdToken(credential, expectedClientId);
      if (verified.error) {
        return jsonResponse(request, { error: verified.error }, 401, { noStore: true });
      }

      const allowedEmails = await getAllowedAdminEmails(db);
      if (!allowedEmails.includes(verified.email)) {
        return jsonResponse(
          request,
          {
            error: `Access denied. ${verified.email} is not authorized to access the MER Admin Portal.`
          },
          403,
          { noStore: true }
        );
      }

      const sessionToken = await signAdminSession(verified, env, db);
      return jsonResponse(
        request,
        {
          ok: true,
          user: verified,
          allowedEmails
        },
        200,
        {
          noStore: true,
          extraHeaders: {
            'Set-Cookie': buildSessionCookieHeader(request, sessionToken, SESSION_TTL_SECONDS)
          }
        }
      );
    }

    // Protected Admin Endpoints below
    if (route.startsWith('admin/')) {
      if (method !== 'GET' && !verifyCsrfHeaders(request)) {
        return jsonResponse(request, { error: 'Forbidden cross-site request.' }, 403, { noStore: true });
      }

      const adminUser = await verifyAdminSession(request, env, db);
      if (!adminUser) {
        return jsonResponse(
          request,
          { error: 'Unauthorized. Please sign in with an authorized Google account.' },
          401,
          { noStore: true }
        );
      }

      // GET /api/admin/me
      if (route === 'admin/me' && method === 'GET') {
        const allowedEmails = await getAllowedAdminEmails(db);
        return jsonResponse(request, { ok: true, user: adminUser, allowedEmails }, 200, { noStore: true });
      }

      // GET /api/admin/storage-status (reports active photo storage backend: R2 vs D1 fallback)
      if (route === 'admin/storage-status' && method === 'GET') {
        await ensureEquipmentPhotosTable(db);
        const statsRow = await db
          .prepare(`
            SELECT
              COUNT(*) AS total_photos,
              SUM(CASE WHEN storage_type = 'r2' THEN 1 ELSE 0 END) AS r2_photos,
              SUM(CASE WHEN storage_type = 'd1' THEN 1 ELSE 0 END) AS d1_photos,
              SUM(CASE WHEN storage_type = 'url' THEN 1 ELSE 0 END) AS url_photos,
              COALESCE(SUM(file_size), 0) AS total_bytes,
              COALESCE(SUM(CASE WHEN storage_type = 'd1' THEN LENGTH(COALESCE(image_data, '')) ELSE 0 END), 0) AS d1_bytes
            FROM equipment_photos
          `)
          .first();
        const r2Bound = Boolean(env.MEDIA);
        return jsonResponse(
          request,
          {
            ok: true,
            mode: r2Bound ? 'r2' : 'd1',
            r2_bound: r2Bound,
            max_photo_bytes: r2Bound ? MAX_R2_PHOTO_BYTES : MAX_D1_PHOTO_BYTES,
            max_photos_per_unit: MAX_PHOTOS_PER_UNIT,
            stats: {
              total_photos: Number(statsRow?.total_photos || 0),
              r2_photos: Number(statsRow?.r2_photos || 0),
              d1_photos: Number(statsRow?.d1_photos || 0),
              url_photos: Number(statsRow?.url_photos || 0),
              total_bytes: Number(statsRow?.total_bytes || 0),
              d1_bytes: Number(statsRow?.d1_bytes || 0)
            }
          },
          200,
          { noStore: true }
        );
      }

      // POST /api/admin/equipment
      if (route === 'admin/equipment' && method === 'POST') {
        const parsed = await readJsonBody(request, MAX_JSON_BYTES);
        if (parsed.error) {
          return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
        }
        const b = parsed.data;
        const title = cleanSingleLine(b.title || '', 160);
        if (!title) {
          return jsonResponse(request, { error: 'Equipment title is required.' }, 400, { noStore: true });
        }
        const cat = cleanSingleLine(b.category || 'Excavators', 100);
        const status = normalizeEquipmentStatus(b.status);
        const info = await db
          .prepare(`
            INSERT INTO equipment (
              title, stock_number, make, model, year, category, subcategory,
              vehicle_type, condition, location, daily_rate, weekend_rate,
              weekly_rate, monthly_rate, summary_specs, general_info, fuel_type, engine,
              horsepower, weight, lift_capacity, drive, transmission, displacement,
              image_url, status, is_new, is_featured, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          `)
          .bind(
            title,
            cleanSingleLine(b.stock_number || '', 60),
            cleanSingleLine(b.make || '', 80),
            cleanSingleLine(b.model || '', 100),
            b.year ? parsePositiveInt(b.year) : null,
            cat,
            cleanSingleLine(b.subcategory || cat, 100),
            cleanSingleLine(b.vehicle_type || cat, 100),
            cleanSingleLine(b.condition || 'Rental', 40),
            cleanSingleLine(b.location || 'Manchester & Hermon, ME', 100),
            parseNum(b.daily_rate),
            parseNum(b.weekend_rate),
            parseNum(b.weekly_rate),
            parseNum(b.monthly_rate),
            cleanStr(b.summary_specs || '', 500),
            cleanStr(b.general_info || 'No Description is Available for this Unit', 4000),
            cleanSingleLine(b.fuel_type || '', 60) || null,
            cleanSingleLine(b.engine || '', 100) || null,
            cleanSingleLine(b.horsepower || '', 60) || null,
            cleanSingleLine(b.weight || '', 60) || null,
            cleanSingleLine(b.lift_capacity || '', 60) || null,
            cleanSingleLine(b.drive || '', 60) || null,
            cleanSingleLine(b.transmission || '', 60) || null,
            cleanSingleLine(b.displacement || '', 60) || null,
            sanitizeImageUrl(b.image_url),
            status,
            b.is_new === true || b.is_new === 1 || b.is_new === '1' || b.is_new === 'on' ? 1 : 0,
            b.is_featured === false || b.is_featured === 0 || b.is_featured === '0' ? 0 : 1
          )
          .run();
        return jsonResponse(request, { ok: true, id: info?.meta?.last_row_id || null }, 200, { noStore: true });
      }

      // POST /api/admin/equipment/bulk (bulk status update)
      if (route === 'admin/equipment/bulk' && method === 'POST') {
        const parsed = await readJsonBody(request, MAX_JSON_BYTES);
        if (parsed.error) {
          return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
        }
        const b = parsed.data;
        const ids = Array.isArray(b.ids) ? b.ids.map(parsePositiveInt).filter(Boolean).slice(0, 300) : [];
        if (ids.length === 0) {
          return jsonResponse(request, { error: 'No valid equipment IDs selected.' }, 400, { noStore: true });
        }
        const placeholders = ids.map(() => '?').join(', ');
        if (b.status !== undefined) {
          const nextStatus = normalizeEquipmentStatus(b.status);
          await db
            .prepare(`UPDATE equipment SET status = ?, updated_at = datetime('now') WHERE id IN (${placeholders})`)
            .bind(nextStatus, ...ids)
            .run();
          return jsonResponse(request, { ok: true, updated: ids.length, status: nextStatus }, 200, { noStore: true });
        }
        if (b.location !== undefined) {
          const nextLocation = cleanSingleLine(b.location, 100);
          if (!nextLocation) {
            return jsonResponse(request, { error: 'Location is required.' }, 400, { noStore: true });
          }
          await db
            .prepare(`UPDATE equipment SET location = ?, updated_at = datetime('now') WHERE id IN (${placeholders})`)
            .bind(nextLocation, ...ids)
            .run();
          return jsonResponse(request, { ok: true, updated: ids.length, location: nextLocation }, 200, { noStore: true });
        }
        return jsonResponse(request, { error: 'No bulk update action specified.' }, 400, { noStore: true });
      }

      // MULTI-PHOTO GALLERY ENDPOINTS: /api/admin/equipment/:id/photos[/:photoId|/reorder]
      if (routeParts[0] === 'admin' && routeParts[1] === 'equipment' && routeParts[2] && routeParts[3] === 'photos') {
        const eqId = parsePositiveInt(routeParts[2]);
        if (!eqId) {
          return jsonResponse(request, { error: 'Invalid equipment ID.' }, 400, { noStore: true });
        }
        await ensureEquipmentPhotosTable(db);
        const eqRow = await db.prepare('SELECT id, image_url FROM equipment WHERE id = ?').bind(eqId).first();
        if (!eqRow) {
          return jsonResponse(request, { error: 'Equipment unit not found.' }, 404, { noStore: true });
        }

        // GET /api/admin/equipment/:id/photos
        if (!routeParts[4] && method === 'GET') {
          const photos = await getUnitPhotos(db, eqId);
          return jsonResponse(
            request,
            {
              ok: true,
              equipment_id: eqId,
              storage_mode: env.MEDIA ? 'r2' : 'd1',
              max_photo_bytes: env.MEDIA ? MAX_R2_PHOTO_BYTES : MAX_D1_PHOTO_BYTES,
              photos
            },
            200,
            { noStore: true }
          );
        }

        // PUT /api/admin/equipment/:id/photos/reorder
        if (routeParts[4] === 'reorder' && method === 'PUT') {
          const parsed = await readJsonBody(request, MAX_JSON_BYTES);
          if (parsed.error) {
            return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
          }
          const ids = Array.isArray(parsed.data.photo_ids)
            ? parsed.data.photo_ids.map(parsePositiveInt).filter(Boolean)
            : [];
          if (ids.length === 0) {
            return jsonResponse(request, { error: 'photo_ids array is required.' }, 400, { noStore: true });
          }
          const primaryId = parsePositiveInt(parsed.data.primary_id) || ids[0];
          await db.prepare('UPDATE equipment_photos SET is_primary = 0 WHERE equipment_id = ?').bind(eqId).run();
          for (let i = 0; i < ids.length; i++) {
            await db
              .prepare(`
                UPDATE equipment_photos
                SET sort_order = ?, is_primary = ?, updated_at = datetime('now')
                WHERE id = ? AND equipment_id = ?
              `)
              .bind(i, ids[i] === primaryId ? 1 : 0, ids[i], eqId)
              .run();
          }
          const imageUrl = await syncEquipmentCoverPhoto(db, eqId);
          const photos = await getUnitPhotos(db, eqId);
          return jsonResponse(request, { ok: true, photos, image_url: imageUrl }, 200, { noStore: true });
        }

        // POST /api/admin/equipment/:id/photos (upload binary file or add URL / base64 photo)
        if (!routeParts[4] && method === 'POST') {
          const existingCountRow = await db
            .prepare('SELECT COUNT(*) AS cnt, COALESCE(MAX(sort_order), -1) AS max_ord FROM equipment_photos WHERE equipment_id = ?')
            .bind(eqId)
            .first();
          let existingCount = Number(existingCountRow?.cnt || 0);
          let nextOrder = Number(existingCountRow?.max_ord ?? -1) + 1;

          if (existingCount >= MAX_PHOTOS_PER_UNIT) {
            return jsonResponse(
              request,
              { error: `Maximum of ${MAX_PHOTOS_PER_UNIT} photos per unit reached. Remove a photo before adding more.` },
              400,
              { noStore: true }
            );
          }

          const contentTypeHeader = (request.headers.get('Content-Type') || '').toLowerCase();
          const nowTs = String(Date.now());
          const r2Bound = Boolean(env.MEDIA);

          let bytes = null;
          let detectedMime = null;
          let urlVal = '';
          let caption = '';
          let width = null;
          let height = null;
          let makePrimary = false;
          let seedLegacyUrl = '';

          if (contentTypeHeader.includes('multipart/form-data')) {
            let form;
            try {
              form = await request.formData();
            } catch {
              return jsonResponse(request, { error: 'Invalid multipart upload.' }, 400, { noStore: true });
            }
            const file = form.get('file');
            caption = cleanSingleLine(form.get('caption') || '', 160);
            width = parsePositiveInt(form.get('width'));
            height = parsePositiveInt(form.get('height'));
            makePrimary = form.get('is_primary') === '1' || form.get('is_primary') === 'true';
            seedLegacyUrl = cleanStr(form.get('seed_legacy_url') || '', 500);

            if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
              return jsonResponse(request, { error: 'Please select an image file to upload.' }, 400, { noStore: true });
            }
            const maxAllowed = r2Bound ? MAX_R2_PHOTO_BYTES : MAX_D1_PHOTO_BYTES;
            if (file.size > maxAllowed) {
              const limitLabel = r2Bound ? '10 MB' : '650 KB (optimized)';
              return jsonResponse(
                request,
                { error: `Photo exceeds the ${limitLabel} upload limit.` },
                413,
                { noStore: true }
              );
            }
            const ab = await file.arrayBuffer();
            bytes = new Uint8Array(ab);
            if (bytes.byteLength > maxAllowed) {
              return jsonResponse(request, { error: 'Photo exceeds upload size limit.' }, 413, { noStore: true });
            }
            detectedMime = detectImageMimeFromBytes(bytes);
            if (!detectedMime) {
              return jsonResponse(
                request,
                { error: 'Unsupported file format. Please upload JPG, PNG, or WebP images.' },
                400,
                { noStore: true }
              );
            }
          } else {
            const maxJsonUpload = r2Bound ? 14 * 1024 * 1024 : 1.2 * 1024 * 1024;
            const parsed = await readJsonBody(request, maxJsonUpload);
            if (parsed.error) {
              return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
            }
            const b = parsed.data;
            caption = cleanSingleLine(b.caption || '', 160);
            width = parsePositiveInt(b.width);
            height = parsePositiveInt(b.height);
            makePrimary = b.is_primary === true || b.is_primary === 1 || b.is_primary === '1';
            seedLegacyUrl = cleanStr(b.seed_legacy_url || '', 500);

            if (b.image_data) {
              const rawData = String(b.image_data).trim();
              const match = rawData.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
              if (!match) {
                return jsonResponse(request, { error: 'Please provide a valid JPG, PNG, or WebP image.' }, 400, { noStore: true });
              }
              const b64Clean = match[2].replace(/\s+/g, '');
              bytes = base64ToUint8(b64Clean);
              const maxAllowed = r2Bound ? MAX_R2_PHOTO_BYTES : MAX_D1_PHOTO_BYTES;
              if (bytes.byteLength > maxAllowed) {
                return jsonResponse(
                  request,
                  { error: 'Photo is too large after optimization. Please choose a smaller photo.' },
                  413,
                  { noStore: true }
                );
              }
              detectedMime = detectImageMimeFromBytes(bytes);
              if (!detectedMime) {
                return jsonResponse(request, { error: 'Invalid image file signature.' }, 400, { noStore: true });
              }
            } else if (b.image_url) {
              const safeUrl = sanitizeImageUrl(b.image_url, '');
              if (!safeUrl) {
                return jsonResponse(
                  request,
                  { error: 'Please provide a valid https:// or /images/... photo URL.' },
                  400,
                  { noStore: true }
                );
              }
              urlVal = safeUrl;
            } else {
              return jsonResponse(request, { error: 'Provide a photo file or image_url.' }, 400, { noStore: true });
            }
          }

          // Preserve existing legacy equipment.image_url as photo #1 when starting a gallery
          if (existingCount === 0 && seedLegacyUrl) {
            const safeLegacy = sanitizeImageUrl(seedLegacyUrl, '');
            const isPlaceholder = !safeLegacy || safeLegacy === '/images/categories/cta1.svg';
            if (!isPlaceholder && safeLegacy !== urlVal) {
              await db
                .prepare(`
                  INSERT INTO equipment_photos (
                    equipment_id, storage_type, url, content_type, caption,
                    sort_order, is_primary, file_size, updated_at
                  ) VALUES (?, 'url', ?, 'url', '', 0, ?, 0, ?)
                `)
                .bind(eqId, safeLegacy, makePrimary ? 0 : 1, nowTs)
                .run();
              existingCount = 1;
              nextOrder = 1;
            }
          }

          const shouldBePrimary = makePrimary || existingCount === 0;
          if (shouldBePrimary) {
            await db.prepare('UPDATE equipment_photos SET is_primary = 0 WHERE equipment_id = ?').bind(eqId).run();
          }

          let insertedId = null;

          if (urlVal) {
            const info = await db
              .prepare(`
                INSERT INTO equipment_photos (
                  equipment_id, storage_type, url, content_type, caption,
                  sort_order, is_primary, width, height, file_size, updated_at
                ) VALUES (?, 'url', ?, 'url', ?, ?, ?, ?, ?, 0, ?)
              `)
              .bind(eqId, urlVal, caption, nextOrder, shouldBePrimary ? 1 : 0, width, height, nowTs)
              .run();
            insertedId = info?.meta?.last_row_id || null;
          } else if (r2Bound) {
            const ext = mimeToExt(detectedMime);
            const randHex = Array.from(crypto.getRandomValues(new Uint8Array(6)))
              .map((n) => n.toString(16).padStart(2, '0'))
              .join('');
            const r2Key = `equipment/${eqId}/${nowTs}-${randHex}.${ext}`;
            await env.MEDIA.put(r2Key, bytes, {
              httpMetadata: {
                contentType: detectedMime,
                cacheControl: 'public, max-age=31536000, immutable'
              }
            });
            const info = await db
              .prepare(`
                INSERT INTO equipment_photos (
                  equipment_id, storage_type, r2_key, content_type, caption,
                  sort_order, is_primary, width, height, file_size, updated_at
                ) VALUES (?, 'r2', ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `)
              .bind(
                eqId,
                r2Key,
                detectedMime,
                caption,
                nextOrder,
                shouldBePrimary ? 1 : 0,
                width,
                height,
                bytes.byteLength,
                nowTs
              )
              .run();
            insertedId = info?.meta?.last_row_id || null;
          } else {
            const b64 = uint8ToBase64(bytes);
            const info = await db
              .prepare(`
                INSERT INTO equipment_photos (
                  equipment_id, storage_type, content_type, image_data, caption,
                  sort_order, is_primary, width, height, file_size, updated_at
                ) VALUES (?, 'd1', ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `)
              .bind(
                eqId,
                detectedMime,
                b64,
                caption,
                nextOrder,
                shouldBePrimary ? 1 : 0,
                width,
                height,
                bytes.byteLength,
                nowTs
              )
              .run();
            insertedId = info?.meta?.last_row_id || null;
          }

          const imageUrl = await syncEquipmentCoverPhoto(db, eqId);
          const photos = await getUnitPhotos(db, eqId);
          const createdPhoto = photos.find((p) => Number(p.id) === Number(insertedId)) || photos[photos.length - 1] || null;
          return jsonResponse(
            request,
            {
              ok: true,
              photo: createdPhoto,
              photos,
              image_url: imageUrl,
              storage_mode: r2Bound ? 'r2' : 'd1'
            },
            200,
            { noStore: true }
          );
        }

        // PATCH or DELETE /api/admin/equipment/:id/photos/:photoId
        if (routeParts[4]) {
          const photoId = parsePositiveInt(routeParts[4]);
          if (!photoId) {
            return jsonResponse(request, { error: 'Invalid photo ID.' }, 400, { noStore: true });
          }
          const existingPhoto = await db
            .prepare('SELECT id, storage_type, r2_key FROM equipment_photos WHERE id = ? AND equipment_id = ?')
            .bind(photoId, eqId)
            .first();
          if (!existingPhoto) {
            return jsonResponse(request, { error: 'Photo not found.' }, 404, { noStore: true });
          }

          if (method === 'PATCH') {
            const parsed = await readJsonBody(request, MAX_JSON_BYTES);
            if (parsed.error) {
              return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
            }
            const b = parsed.data;
            const sets = [];
            const vals = [];
            if (b.caption !== undefined) {
              sets.push('caption = ?');
              vals.push(cleanSingleLine(b.caption || '', 160));
            }
            if (b.is_primary === true || b.is_primary === 1 || b.is_primary === '1') {
              await db.prepare('UPDATE equipment_photos SET is_primary = 0 WHERE equipment_id = ?').bind(eqId).run();
              sets.push('is_primary = 1');
            }
            if (sets.length === 0) {
              return jsonResponse(request, { error: 'No updatable photo fields provided.' }, 400, { noStore: true });
            }
            sets.push("updated_at = datetime('now')");
            vals.push(photoId, eqId);
            await db
              .prepare(`UPDATE equipment_photos SET ${sets.join(', ')} WHERE id = ? AND equipment_id = ?`)
              .bind(...vals)
              .run();
            const imageUrl = await syncEquipmentCoverPhoto(db, eqId);
            const photos = await getUnitPhotos(db, eqId);
            return jsonResponse(request, { ok: true, photos, image_url: imageUrl }, 200, { noStore: true });
          }

          if (method === 'DELETE') {
            if (existingPhoto.storage_type === 'r2' && existingPhoto.r2_key) {
              await deleteR2ObjectSafe(env, existingPhoto.r2_key);
            }
            await db
              .prepare('DELETE FROM equipment_photos WHERE id = ? AND equipment_id = ?')
              .bind(photoId, eqId)
              .run();
            const imageUrl = await syncEquipmentCoverPhoto(db, eqId);
            const photos = await getUnitPhotos(db, eqId);
            return jsonResponse(request, { ok: true, photos, image_url: imageUrl }, 200, { noStore: true });
          }
        }
      }

      // PUT, PATCH, or DELETE /api/admin/equipment/:id
      if (routeParts[0] === 'admin' && routeParts[1] === 'equipment' && routeParts[2] && routeParts.length === 3) {
        const eqId = parsePositiveInt(routeParts[2]);
        if (!eqId) {
          return jsonResponse(request, { error: 'Invalid equipment ID.' }, 400, { noStore: true });
        }

        if (method === 'PATCH') {
          const parsed = await readJsonBody(request, MAX_JSON_BYTES);
          if (parsed.error) {
            return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
          }
          const b = parsed.data;
          const sets = [];
          const vals = [];
          if (b.status !== undefined) {
            sets.push('status = ?');
            vals.push(normalizeEquipmentStatus(b.status));
          }
          if (b.location !== undefined) {
            const loc = cleanSingleLine(b.location, 100);
            if (loc) {
              sets.push('location = ?');
              vals.push(loc);
            }
          }
          if (b.is_featured !== undefined) {
            sets.push('is_featured = ?');
            vals.push(b.is_featured ? 1 : 0);
          }
          if (b.is_new !== undefined) {
            sets.push('is_new = ?');
            vals.push(b.is_new ? 1 : 0);
          }
          for (const rateKey of ['daily_rate', 'weekend_rate', 'weekly_rate', 'monthly_rate']) {
            if (b[rateKey] !== undefined) {
              sets.push(`${rateKey} = ?`);
              vals.push(parseNum(b[rateKey]));
            }
          }
          if (sets.length === 0) {
            return jsonResponse(request, { error: 'No updatable fields provided.' }, 400, { noStore: true });
          }
          sets.push("updated_at = datetime('now')");
          vals.push(eqId);
          await db.prepare(`UPDATE equipment SET ${sets.join(', ')} WHERE id = ?`).bind(...vals).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }

        if (method === 'PUT') {
          const parsed = await readJsonBody(request, MAX_JSON_BYTES);
          if (parsed.error) {
            return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
          }
          const b = parsed.data;
          const title = cleanSingleLine(b.title || '', 160);
          if (!title) {
            return jsonResponse(request, { error: 'Equipment title is required.' }, 400, { noStore: true });
          }
          const existingEq = await db.prepare('SELECT location, image_url FROM equipment WHERE id = ?').bind(eqId).first();
          const cat = cleanSingleLine(b.category || 'Excavators', 100);
          const status = normalizeEquipmentStatus(b.status);
          const nextLocation = b.location !== undefined && String(b.location).trim()
            ? cleanSingleLine(b.location, 100)
            : (existingEq?.location || 'Manchester & Hermon, ME');
          const nextImageUrl = b.image_url !== undefined
            ? sanitizeImageUrl(b.image_url)
            : (existingEq?.image_url || '/images/categories/cta1.svg');
          await db
            .prepare(`
              UPDATE equipment SET
                title = ?, stock_number = ?, make = ?, model = ?, year = ?,
                category = ?, subcategory = ?, vehicle_type = ?, condition = ?, location = ?,
                daily_rate = ?, weekend_rate = ?, weekly_rate = ?, monthly_rate = ?,
                summary_specs = ?, general_info = ?, fuel_type = ?, engine = ?,
                horsepower = ?, weight = ?, lift_capacity = ?,
                drive = ?, transmission = ?, displacement = ?,
                image_url = ?, status = ?, is_new = ?, is_featured = ?,
                updated_at = datetime('now')
              WHERE id = ?
            `)
            .bind(
              title,
              cleanSingleLine(b.stock_number || '', 60),
              cleanSingleLine(b.make || '', 80),
              cleanSingleLine(b.model || '', 100),
              b.year ? parsePositiveInt(b.year) : null,
              cat,
              cleanSingleLine(b.subcategory || cat, 100),
              cleanSingleLine(b.vehicle_type || cat, 100),
              cleanSingleLine(b.condition || 'Rental', 40),
              nextLocation,
              parseNum(b.daily_rate),
              parseNum(b.weekend_rate),
              parseNum(b.weekly_rate),
              parseNum(b.monthly_rate),
              cleanStr(b.summary_specs || '', 500),
              cleanStr(b.general_info || 'No Description is Available for this Unit', 4000),
              cleanSingleLine(b.fuel_type || '', 60) || null,
              cleanSingleLine(b.engine || '', 100) || null,
              cleanSingleLine(b.horsepower || '', 60) || null,
              cleanSingleLine(b.weight || '', 60) || null,
              cleanSingleLine(b.lift_capacity || '', 60) || null,
              cleanSingleLine(b.drive || '', 60) || null,
              cleanSingleLine(b.transmission || '', 60) || null,
              cleanSingleLine(b.displacement || '', 60) || null,
              nextImageUrl,
              status,
              b.is_new === true || b.is_new === 1 || b.is_new === '1' || b.is_new === 'on' ? 1 : 0,
              b.is_featured === false || b.is_featured === 0 || b.is_featured === '0' ? 0 : 1,
              eqId
            )
            .run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }

        if (method === 'DELETE') {
          await ensureEquipmentPhotosTable(db);
          const { results: eqPhotos } = await db
            .prepare('SELECT storage_type, r2_key FROM equipment_photos WHERE equipment_id = ?')
            .bind(eqId)
            .all();
          for (const p of eqPhotos || []) {
            if (p.storage_type === 'r2' && p.r2_key) {
              await deleteR2ObjectSafe(env, p.r2_key);
            }
          }
          await db.prepare('DELETE FROM equipment_photos WHERE equipment_id = ?').bind(eqId).run();
          await db.prepare('DELETE FROM equipment WHERE id = ?').bind(eqId).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }
      }

      // GET /api/admin/leads
      if (route === 'admin/leads' && method === 'GET') {
        const { results } = await db
          .prepare('SELECT * FROM leads ORDER BY created_at DESC, id DESC LIMIT 500')
          .all();
        return jsonResponse(request, { leads: results || [] }, 200, { noStore: true });
      }

      // PUT or DELETE /api/admin/leads/:id
      if (routeParts[0] === 'admin' && routeParts[1] === 'leads' && routeParts[2]) {
        const leadId = parsePositiveInt(routeParts[2]);
        if (!leadId) {
          return jsonResponse(request, { error: 'Invalid lead ID.' }, 400, { noStore: true });
        }

        if (method === 'PUT') {
          const parsed = await readJsonBody(request, MAX_JSON_BYTES);
          if (parsed.error) {
            return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
          }
          const nextStatus = cleanSingleLine(parsed.data.status || '', 40);
          if (!ALLOWED_LEAD_STATUSES.has(nextStatus)) {
            return jsonResponse(request, { error: 'Invalid lead status.' }, 400, { noStore: true });
          }
          await db
            .prepare('UPDATE leads SET status = ? WHERE id = ?')
            .bind(nextStatus, leadId)
            .run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }

        if (method === 'DELETE') {
          await db.prepare('DELETE FROM leads WHERE id = ?').bind(leadId).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }
      }

      // PUT /api/admin/settings
      if (route === 'admin/settings' && method === 'PUT') {
        const parsed = await readJsonBody(request, MAX_JSON_BYTES);
        if (parsed.error) {
          return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
        }
        const body = parsed.data;
        const allowedKeys = new Set([
          'notification_email',
          'manchester_phone',
          'hermon_phone',
          'admin_allowed_emails'
        ]);
        const entries = Object.entries(body || {});
        for (const [key, value] of entries) {
          if (!allowedKeys.has(key)) continue;
          if (value === undefined || value === null || value === '') continue;

          let finalVal = cleanStr(value, 4000);
          if (key === 'admin_allowed_emails') {
            const parsedEmails = parseAllowedEmails(finalVal);
            if (parsedEmails.length === 0) {
              return jsonResponse(
                request,
                { error: 'At least one valid authorized admin email address is required.' },
                400,
                { noStore: true }
              );
            }
            if (!parsedEmails.includes(adminUser.email)) {
              parsedEmails.unshift(adminUser.email);
            }
            finalVal = parsedEmails.join('\n');
          } else if (key === 'notification_email') {
            const parsedNotify = parseAllowedEmails(finalVal);
            if (parsedNotify.length === 0) {
              return jsonResponse(
                request,
                { error: 'Please provide at least one valid notification email address.' },
                400,
                { noStore: true }
              );
            }
            finalVal = parsedNotify.join(', ');
          } else {
            finalVal = cleanSingleLine(finalVal, 40);
          }

          await db
            .prepare(`
              INSERT INTO site_settings (key, value, updated_at)
              VALUES (?, ?, datetime('now'))
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
            `)
            .bind(key, finalVal)
            .run();
        }
        const allowedEmails = await getAllowedAdminEmails(db);
        return jsonResponse(request, { ok: true, allowedEmails }, 200, { noStore: true });
      }

      // PUT or DELETE /api/admin/category-images/:id
      if (routeParts[0] === 'admin' && routeParts[1] === 'category-images' && routeParts[2]) {
        const catId = parsePositiveInt(routeParts[2]);
        if (!catId || catId > 50) {
          return jsonResponse(request, { error: 'Invalid category ID.' }, 400, { noStore: true });
        }

        await db
          .prepare(`
            CREATE TABLE IF NOT EXISTS category_images (
              category_id INTEGER PRIMARY KEY,
              content_type TEXT NOT NULL,
              image_data TEXT NOT NULL,
              updated_at TEXT DEFAULT (datetime('now'))
            )
          `)
          .run();

        if (method === 'PUT') {
          const parsed = await readJsonBody(request, 1.5 * 1024 * 1024);
          if (parsed.error) {
            return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
          }
          const b = parsed.data;
          const nowTs = String(Date.now());

          if (b.image_data) {
            const rawData = String(b.image_data).trim();
            const match = rawData.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
            if (!match) {
              return jsonResponse(
                request,
                { error: 'Please upload a valid JPG, PNG, or WebP image.' },
                400,
                { noStore: true }
              );
            }
            const mime = match[1];
            const b64 = match[2].replace(/\s+/g, '');
            if (b64.length > 950 * 1024) {
              return jsonResponse(
                request,
                { error: 'Image is too large after compression. Please choose a smaller photo.' },
                400,
                { noStore: true }
              );
            }
            await db
              .prepare(`
                INSERT INTO category_images (category_id, content_type, image_data, updated_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(category_id) DO UPDATE SET
                  content_type = excluded.content_type,
                  image_data = excluded.image_data,
                  updated_at = excluded.updated_at
              `)
              .bind(catId, mime, b64, nowTs)
              .run();

            return jsonResponse(
              request,
              {
                ok: true,
                id: catId,
                url: `/api/category-image/${catId}?v=${encodeURIComponent(nowTs)}`,
                source: 'upload',
                updated_at: nowTs
              },
              200,
              { noStore: true }
            );
          }

          if (b.image_url) {
            const rawUrl = cleanStr(b.image_url, 500);
            const safeUrl = sanitizeImageUrl(rawUrl, '');
            if (!safeUrl) {
              return jsonResponse(
                request,
                { error: 'Please provide a valid https:// or /images/... photo URL.' },
                400,
                { noStore: true }
              );
            }
            await db
              .prepare(`
                INSERT INTO category_images (category_id, content_type, image_data, updated_at)
                VALUES (?, 'url', ?, ?)
                ON CONFLICT(category_id) DO UPDATE SET
                  content_type = 'url',
                  image_data = excluded.image_data,
                  updated_at = excluded.updated_at
              `)
              .bind(catId, safeUrl, nowTs)
              .run();

            return jsonResponse(
              request,
              {
                ok: true,
                id: catId,
                url: safeUrl,
                source: 'url',
                updated_at: nowTs
              },
              200,
              { noStore: true }
            );
          }

          return jsonResponse(request, { error: 'Please upload an image or provide an image URL.' }, 400, { noStore: true });
        }

        if (method === 'DELETE') {
          await db.prepare('DELETE FROM category_images WHERE category_id = ?').bind(catId).run();
          return jsonResponse(request, { ok: true, id: catId }, 200, { noStore: true });
        }
      }

      // GET /api/admin/analytics?range=7d|30d|90d|all
      if (route === 'admin/analytics' && method === 'GET') {
        await ensureAnalyticsTable(db);
        const urlObj = new URL(request.url);
        const rawRange = (urlObj.searchParams.get('range') || '30d').toLowerCase();
        const range = ['7d', '30d', '90d', 'all'].includes(rawRange) ? rawRange : '30d';

        let stmt;
        if (range === 'all') {
          stmt = db.prepare(`
            SELECT session_id, event_type, path, category, equipment_id,
                   equipment_title, label, referrer_source, referrer_domain,
                   utm_source, utm_medium, utm_campaign, device_type, created_at
            FROM analytics_events
            ORDER BY id ASC
            LIMIT 15000
          `);
        } else {
          const offset = range === '7d' ? '-7 days' : range === '90d' ? '-90 days' : '-30 days';
          stmt = db
            .prepare(`
              SELECT session_id, event_type, path, category, equipment_id,
                     equipment_title, label, referrer_source, referrer_domain,
                     utm_source, utm_medium, utm_campaign, device_type, created_at
              FROM analytics_events
              WHERE created_at >= datetime('now', ?)
              ORDER BY id ASC
              LIMIT 15000
            `)
            .bind(offset);
        }

        const { results } = await stmt.all();
        const analytics = buildAnalyticsPayload(results || [], range);
        analytics.crm = await buildCrmAnalyticsPayload(db);
        return jsonResponse(request, { ok: true, analytics }, 200, { noStore: true });
      }

      // =========================================================
      // CRM & STRICTLY READ-ONLY EZRENTOUT ENDPOINTS
      // =========================================================

      // GET /api/admin/crm/overview
      if (route === 'admin/crm/overview' && method === 'GET') {
        await ensureCrmTables(db);
        const cfg = getEzrConfig(env);
        const lastSyncAt = await getSetting(db, 'crm_last_sync_at', '');
        const lastSyncMs = lastSyncAt ? Date.parse(lastSyncAt) : 0;
        const syncStale = Boolean(
          cfg.configured && (!lastSyncMs || Date.now() - lastSyncMs >= 60 * 60 * 1000)
        );

        const [
          { results: accounts },
          { results: orders },
          { results: deals },
          { results: tasks },
          { results: notes },
          { results: assets },
          { results: refs },
          { results: syncLogs },
          orderCovRow,
          itemCovRow,
          assetCovRow,
          accCovRow,
          crmAnalytics
        ] = await Promise.all([
          db
            .prepare(`
              SELECT id, source, ezr_id, account_type, name, company_name, parent_ezr_business_id,
                     email, phone, city, state, address, industry, tax_exempt, is_active,
                     assigned_rep, preferred_branch, tier, custom_tags, lifetime_spend,
                     open_balance, order_count, active_order_count, last_order_date,
                     created_at, updated_at
              FROM crm_accounts
              ORDER BY lifetime_spend DESC, active_order_count DESC, updated_at DESC
              LIMIT 600
            `)
            .all(),
          db
            .prepare(`
              SELECT id, ezr_order_id, order_number, account_ezr_id, customer_name, business_name,
                     status, start_date, due_date, return_date, total_amount, paid_amount, balance_due,
                     location_name, assigned_rep, item_count, items_summary, description, synced_at
              FROM crm_orders
              ORDER BY COALESCE(start_date, '') DESC, id DESC
              LIMIT 400
            `)
            .all(),
          db
            .prepare('SELECT * FROM crm_deals ORDER BY updated_at DESC, id DESC LIMIT 300')
            .all(),
          db
            .prepare(`
              SELECT * FROM crm_tasks
              ORDER BY CASE WHEN status = 'Open' THEN 0 ELSE 1 END,
                       COALESCE(NULLIF(due_date, ''), '9999-12-31') ASC,
                       id DESC
              LIMIT 300
            `)
            .all(),
          db
            .prepare('SELECT * FROM crm_notes ORDER BY created_at DESC, id DESC LIMIT 250')
            .all(),
          db
            .prepare(`
              SELECT id, ezr_asset_id, sequence_num, identifier, name, group_name, unit_type, location_name,
                     ezr_status, mapped_status, in_maintenance, maintenance_note,
                     checked_out_to, matched_equipment_id, synced_at
              FROM crm_ezr_assets
              ORDER BY in_maintenance DESC, CASE WHEN mapped_status = 'On Rent' THEN 0 ELSE 1 END, name ASC
              LIMIT 1500
            `)
            .all(),
          db.prepare('SELECT ref_type, ezr_id, name, email, role, city, is_active FROM crm_ezr_refs ORDER BY name ASC').all(),
          db.prepare('SELECT * FROM crm_sync_logs ORDER BY id DESC LIMIT 15').all(),
          db
            .prepare(`
              SELECT
                COUNT(*) AS total_orders,
                MIN(NULLIF(start_date, '')) AS min_date,
                MAX(CASE WHEN start_date != '' AND start_date <= date('now', '+7 days') THEN start_date END) AS max_recent_date,
                MAX(NULLIF(start_date, '')) AS max_date
              FROM crm_orders
            `)
            .first(),
          db.prepare('SELECT COUNT(*) AS total_items FROM crm_order_items').first(),
          db.prepare('SELECT COUNT(*) AS total_assets FROM crm_ezr_assets').first(),
          db.prepare('SELECT COUNT(*) AS total_accounts FROM crm_accounts').first(),
          buildCrmAnalyticsPayload(db)
        ]);

        const orderCoverage = {
          totalOrders: Number(orderCovRow?.total_orders) || 0,
          totalItems: Number(itemCovRow?.total_items) || 0,
          totalAssets: Number(assetCovRow?.total_assets) || 0,
          totalAccounts: Number(accCovRow?.total_accounts) || 0,
          minDate: orderCovRow?.min_date || '',
          maxRecentDate: orderCovRow?.max_recent_date || orderCovRow?.max_date || '',
          maxDate: orderCovRow?.max_date || ''
        };

        return jsonResponse(
          request,
          {
            ok: true,
            ezrConfig: {
              configured: cfg.configured,
              hasSubdomain: cfg.hasSubdomain,
              hasToken: cfg.hasToken,
              subdomain: cfg.subdomain,
              subdomainInvalid: cfg.subdomainInvalid,
              readOnly: true
            },
            lastSyncAt,
            syncStale,
            orderCoverage,
            accounts: accounts || [],
            orders: orders || [],
            deals: deals || [],
            tasks: tasks || [],
            notes: notes || [],
            assets: assets || [],
            locations: (refs || []).filter((r) => r.ref_type === 'location'),
            members: (refs || []).filter((r) => r.ref_type === 'member'),
            syncLogs: syncLogs || [],
            analytics: crmAnalytics
          },
          200,
          { noStore: true }
        );
      }

      // POST /api/admin/crm/test-connection (strictly read-only GET to EZRentOut)
      if (route === 'admin/crm/test-connection' && method === 'POST') {
        const limit = await checkRateLimit(db, request, 'ezr_test', 20, 600);
        if (!limit.allowed) {
          return jsonResponse(request, { ok: false, error: 'Too many connection tests. Please wait a minute.' }, 429, { noStore: true });
        }
        const result = await testEzrConnection(env);
        return jsonResponse(request, result, result.ok ? 200 : (result.status || 400), { noStore: true });
      }

      // POST /api/admin/crm/sync (strictly read-only chunked sync from EZRentOut into local D1)
      if (route === 'admin/crm/sync' && method === 'POST') {
        const limit = await checkRateLimit(db, request, 'ezr_sync', 260, 600);
        if (!limit.allowed) {
          return jsonResponse(request, { ok: false, error: 'Sync rate limit reached. Please wait a few minutes.' }, 429, { noStore: true });
        }
        await ensureCrmTables(db);
        const parsed = await readJsonBody(request, MAX_JSON_BYTES);
        if (parsed.error) {
          return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
        }
        const result = await syncEzrResourceChunk(db, env, adminUser, parsed.data);
        return jsonResponse(request, result, result.ok ? 200 : (result.status || 502), { noStore: true });
      }

      // POST /api/admin/crm/accounts (create local CRM account — never writes to EZRentOut)
      if (route === 'admin/crm/accounts' && method === 'POST') {
        const parsed = await readJsonBody(request, MAX_JSON_BYTES);
        if (parsed.error) {
          return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
        }
        const b = parsed.data;
        const name = cleanSingleLine(b.name || '', 180);
        if (!name) {
          return jsonResponse(request, { error: 'Account name is required.' }, 400, { noStore: true });
        }
        const allowedTypes = new Set(['Business', 'Individual', 'Contact']);
        const accountType = allowedTypes.has(b.account_type) ? b.account_type : 'Business';
        const allowedTiers = new Set(['VIP', 'Repeat', 'Active', 'At-Risk', 'Dormant', 'Prospect']);
        const tier = allowedTiers.has(b.tier) ? b.tier : 'Prospect';
        const source = b.source === 'website_lead' ? 'website_lead' : 'manual';

        const info = await db
          .prepare(`
            INSERT INTO crm_accounts (
              source, account_type, name, company_name, email, phone, city, state, address,
              industry, assigned_rep, preferred_branch, tier, custom_tags
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .bind(
            source,
            accountType,
            name,
            cleanSingleLine(b.company_name || (accountType === 'Business' ? name : ''), 180),
            cleanSingleLine(b.email || '', 200).toLowerCase(),
            cleanSingleLine(b.phone || '', 60),
            cleanSingleLine(b.city || '', 80),
            cleanSingleLine(b.state || 'ME', 40),
            cleanSingleLine(b.address || '', 240),
            cleanSingleLine(b.industry || '', 80),
            cleanSingleLine(b.assigned_rep || adminUser.email, 120),
            cleanSingleLine(b.preferred_branch || 'Manchester', 60),
            tier,
            cleanSingleLine(b.custom_tags || '', 300)
          )
          .run();

        return jsonResponse(request, { ok: true, id: info?.meta?.last_row_id || null }, 200, { noStore: true });
      }

      // PATCH or DELETE /api/admin/crm/accounts/:id (local CRM metadata only — never writes to EZRentOut)
      if (routeParts[0] === 'admin' && routeParts[1] === 'crm' && routeParts[2] === 'accounts' && routeParts[3]) {
        const accId = parsePositiveInt(routeParts[3]);
        if (!accId) {
          return jsonResponse(request, { error: 'Invalid account ID.' }, 400, { noStore: true });
        }

        if (method === 'PATCH') {
          const parsed = await readJsonBody(request, MAX_JSON_BYTES);
          if (parsed.error) {
            return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
          }
          const b = parsed.data;
          const sets = [];
          const vals = [];
          const allowedTiers = new Set(['VIP', 'Repeat', 'Active', 'At-Risk', 'Dormant', 'Prospect']);
          if (b.custom_tags !== undefined) {
            sets.push('custom_tags = ?');
            vals.push(cleanSingleLine(b.custom_tags, 300));
          }
          if (b.assigned_rep !== undefined) {
            sets.push('assigned_rep = ?');
            vals.push(cleanSingleLine(b.assigned_rep, 120));
          }
          if (b.preferred_branch !== undefined) {
            sets.push('preferred_branch = ?');
            vals.push(cleanSingleLine(b.preferred_branch, 60));
          }
          if (b.tier !== undefined && allowedTiers.has(b.tier)) {
            sets.push('tier = ?');
            vals.push(b.tier);
          }
          if (b.phone !== undefined) {
            sets.push('phone = ?');
            vals.push(cleanSingleLine(b.phone, 60));
          }
          if (b.email !== undefined) {
            sets.push('email = ?');
            vals.push(cleanSingleLine(b.email, 200).toLowerCase());
          }
          if (!sets.length) {
            return jsonResponse(request, { error: 'No editable fields provided.' }, 400, { noStore: true });
          }
          sets.push("updated_at = datetime('now')");
          vals.push(accId);
          await db.prepare(`UPDATE crm_accounts SET ${sets.join(', ')} WHERE id = ?`).bind(...vals).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }

        if (method === 'DELETE') {
          const existing = await db.prepare('SELECT source FROM crm_accounts WHERE id = ?').bind(accId).first();
          if (!existing) {
            return jsonResponse(request, { error: 'Account not found.' }, 404, { noStore: true });
          }
          if (String(existing.source || '').startsWith('ezrentout_')) {
            return jsonResponse(
              request,
              { error: 'EZRentOut-synced accounts are read-only mirrors and cannot be deleted locally.' },
              400,
              { noStore: true }
            );
          }
          await db.prepare('DELETE FROM crm_accounts WHERE id = ?').bind(accId).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }
      }

      // POST /api/admin/crm/deals
      if (route === 'admin/crm/deals' && method === 'POST') {
        const parsed = await readJsonBody(request, MAX_JSON_BYTES);
        if (parsed.error) {
          return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
        }
        const b = parsed.data;
        const title = cleanSingleLine(b.title || '', 180);
        if (!title) {
          return jsonResponse(request, { error: 'Deal title is required.' }, 400, { noStore: true });
        }
        const allowedStages = new Set(['New Lead', 'Qualified', 'Quoted', 'Negotiating', 'Booked / Won', 'Lost']);
        const stage = allowedStages.has(b.stage) ? b.stage : 'New Lead';

        const info = await db
          .prepare(`
            INSERT INTO crm_deals (
              title, account_id, lead_id, contact_name, company_name, email, phone,
              stage, estimated_value, equipment_interest, branch, assigned_to,
              expected_close_date, source, notes, created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .bind(
            title,
            parsePositiveInt(b.account_id),
            parsePositiveInt(b.lead_id),
            cleanSingleLine(b.contact_name || '', 120),
            cleanSingleLine(b.company_name || '', 160),
            cleanSingleLine(b.email || '', 200).toLowerCase(),
            cleanSingleLine(b.phone || '', 60),
            stage,
            Math.max(0, parseNum(b.estimated_value) || 0),
            cleanSingleLine(b.equipment_interest || '', 200),
            cleanSingleLine(b.branch || 'Manchester', 60),
            cleanSingleLine(b.assigned_to || adminUser.email, 120),
            cleanSingleLine(b.expected_close_date || '', 30),
            cleanSingleLine(b.source || 'Website', 60),
            cleanStr(b.notes || '', 2000),
            adminUser.email
          )
          .run();

        return jsonResponse(request, { ok: true, id: info?.meta?.last_row_id || null }, 200, { noStore: true });
      }

      // PATCH or DELETE /api/admin/crm/deals/:id
      if (routeParts[0] === 'admin' && routeParts[1] === 'crm' && routeParts[2] === 'deals' && routeParts[3]) {
        const dealId = parsePositiveInt(routeParts[3]);
        if (!dealId) {
          return jsonResponse(request, { error: 'Invalid deal ID.' }, 400, { noStore: true });
        }

        if (method === 'PATCH') {
          const parsed = await readJsonBody(request, MAX_JSON_BYTES);
          if (parsed.error) {
            return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
          }
          const b = parsed.data;
          const allowedStages = new Set(['New Lead', 'Qualified', 'Quoted', 'Negotiating', 'Booked / Won', 'Lost']);
          const sets = [];
          const vals = [];
          if (b.title !== undefined && cleanSingleLine(b.title, 180)) {
            sets.push('title = ?');
            vals.push(cleanSingleLine(b.title, 180));
          }
          if (b.stage !== undefined && allowedStages.has(b.stage)) {
            sets.push('stage = ?');
            vals.push(b.stage);
          }
          if (b.estimated_value !== undefined) {
            sets.push('estimated_value = ?');
            vals.push(Math.max(0, parseNum(b.estimated_value) || 0));
          }
          if (b.equipment_interest !== undefined) {
            sets.push('equipment_interest = ?');
            vals.push(cleanSingleLine(b.equipment_interest, 200));
          }
          if (b.branch !== undefined) {
            sets.push('branch = ?');
            vals.push(cleanSingleLine(b.branch, 60));
          }
          if (b.assigned_to !== undefined) {
            sets.push('assigned_to = ?');
            vals.push(cleanSingleLine(b.assigned_to, 120));
          }
          if (b.expected_close_date !== undefined) {
            sets.push('expected_close_date = ?');
            vals.push(cleanSingleLine(b.expected_close_date, 30));
          }
          if (b.notes !== undefined) {
            sets.push('notes = ?');
            vals.push(cleanStr(b.notes, 2000));
          }
          if (!sets.length) {
            return jsonResponse(request, { error: 'No updatable deal fields provided.' }, 400, { noStore: true });
          }
          sets.push("updated_at = datetime('now')");
          vals.push(dealId);
          await db.prepare(`UPDATE crm_deals SET ${sets.join(', ')} WHERE id = ?`).bind(...vals).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }

        if (method === 'DELETE') {
          await db.prepare('DELETE FROM crm_deals WHERE id = ?').bind(dealId).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }
      }

      // POST /api/admin/crm/notes (internal CRM activity log)
      if (route === 'admin/crm/notes' && method === 'POST') {
        const parsed = await readJsonBody(request, MAX_JSON_BYTES);
        if (parsed.error) {
          return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
        }
        const b = parsed.data;
        const bodyText = cleanStr(b.body || '', 3000);
        if (!bodyText) {
          return jsonResponse(request, { error: 'Note text is required.' }, 400, { noStore: true });
        }
        const allowedAct = new Set(['Note', 'Call', 'Email', 'Site Visit', 'Quote Sent', 'SMS']);
        const activityType = allowedAct.has(b.activity_type) ? b.activity_type : 'Note';

        const info = await db
          .prepare(`
            INSERT INTO crm_notes (account_id, deal_id, lead_id, activity_type, body, author_email, author_name)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `)
          .bind(
            parsePositiveInt(b.account_id),
            parsePositiveInt(b.deal_id),
            parsePositiveInt(b.lead_id),
            activityType,
            bodyText,
            adminUser.email,
            adminUser.name || adminUser.email
          )
          .run();

        return jsonResponse(request, { ok: true, id: info?.meta?.last_row_id || null }, 200, { noStore: true });
      }

      // DELETE /api/admin/crm/notes/:id
      if (routeParts[0] === 'admin' && routeParts[1] === 'crm' && routeParts[2] === 'notes' && routeParts[3] && method === 'DELETE') {
        const noteId = parsePositiveInt(routeParts[3]);
        if (!noteId) {
          return jsonResponse(request, { error: 'Invalid note ID.' }, 400, { noStore: true });
        }
        await db.prepare('DELETE FROM crm_notes WHERE id = ?').bind(noteId).run();
        return jsonResponse(request, { ok: true }, 200, { noStore: true });
      }

      // POST /api/admin/crm/tasks (internal follow-up task)
      if (route === 'admin/crm/tasks' && method === 'POST') {
        const parsed = await readJsonBody(request, MAX_JSON_BYTES);
        if (parsed.error) {
          return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
        }
        const b = parsed.data;
        const title = cleanSingleLine(b.title || '', 200);
        if (!title) {
          return jsonResponse(request, { error: 'Task title is required.' }, 400, { noStore: true });
        }
        const allowedPrio = new Set(['High', 'Normal', 'Low']);
        const priority = allowedPrio.has(b.priority) ? b.priority : 'Normal';

        const info = await db
          .prepare(`
            INSERT INTO crm_tasks (
              title, account_id, deal_id, lead_id, due_date, priority, status, assigned_to, notes, created_by
            ) VALUES (?, ?, ?, ?, ?, ?, 'Open', ?, ?, ?)
          `)
          .bind(
            title,
            parsePositiveInt(b.account_id),
            parsePositiveInt(b.deal_id),
            parsePositiveInt(b.lead_id),
            cleanSingleLine(b.due_date || '', 30),
            priority,
            cleanSingleLine(b.assigned_to || adminUser.email, 120),
            cleanStr(b.notes || '', 1500),
            adminUser.email
          )
          .run();

        return jsonResponse(request, { ok: true, id: info?.meta?.last_row_id || null }, 200, { noStore: true });
      }

      // PATCH or DELETE /api/admin/crm/tasks/:id
      if (routeParts[0] === 'admin' && routeParts[1] === 'crm' && routeParts[2] === 'tasks' && routeParts[3]) {
        const taskId = parsePositiveInt(routeParts[3]);
        if (!taskId) {
          return jsonResponse(request, { error: 'Invalid task ID.' }, 400, { noStore: true });
        }

        if (method === 'PATCH') {
          const parsed = await readJsonBody(request, MAX_JSON_BYTES);
          if (parsed.error) {
            return jsonResponse(request, { error: parsed.error }, parsed.status, { noStore: true });
          }
          const b = parsed.data;
          const sets = [];
          const vals = [];
          if (b.status === 'Open' || b.status === 'Completed') {
            sets.push('status = ?');
            vals.push(b.status);
            sets.push(b.status === 'Completed' ? "completed_at = datetime('now')" : 'completed_at = NULL');
          }
          if (b.priority && ['High', 'Normal', 'Low'].includes(b.priority)) {
            sets.push('priority = ?');
            vals.push(b.priority);
          }
          if (b.due_date !== undefined) {
            sets.push('due_date = ?');
            vals.push(cleanSingleLine(b.due_date, 30));
          }
          if (b.assigned_to !== undefined) {
            sets.push('assigned_to = ?');
            vals.push(cleanSingleLine(b.assigned_to, 120));
          }
          if (b.title !== undefined && cleanSingleLine(b.title, 200)) {
            sets.push('title = ?');
            vals.push(cleanSingleLine(b.title, 200));
          }
          if (b.notes !== undefined) {
            sets.push('notes = ?');
            vals.push(cleanStr(b.notes, 1500));
          }
          if (!sets.length) {
            return jsonResponse(request, { error: 'No updatable task fields provided.' }, 400, { noStore: true });
          }
          vals.push(taskId);
          await db.prepare(`UPDATE crm_tasks SET ${sets.join(', ')} WHERE id = ?`).bind(...vals).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }

        if (method === 'DELETE') {
          await db.prepare('DELETE FROM crm_tasks WHERE id = ?').bind(taskId).run();
          return jsonResponse(request, { ok: true }, 200, { noStore: true });
        }
      }

      // POST /api/admin/regenerate-pdf
      if (route === 'admin/regenerate-pdf' && method === 'POST') {
        return jsonResponse(
          request,
          {
            ok: true,
            message: 'Interactive Price Sheet and live inventory rates updated.'
          },
          200,
          { noStore: true }
        );
      }
    }

    return jsonResponse(request, { error: 'Not found.' }, 404, { noStore: true });
  } catch (err) {
    console.error('API Error:', err);
    return jsonResponse(request, { error: 'Internal Server Error' }, 500, { noStore: true });
  }
}
