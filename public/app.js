/* Maine Equipment Rentals (MER) — Frontend Application & Router */

const HOMEPAGE_CATEGORIES = [
  { id: 1, label: 'Excavators', filter: 'Excavators' },
  { id: 2, label: 'Excavator Attachments', filter: 'Excavator Attachments' },
  { id: 3, label: 'Skid Steer Loaders', filter: 'Skid Steer Loaders', image: '/images/categories/skid-steer-loaders.png' },
  { id: 4, label: 'Compact Track Loaders', filter: 'Compact Track Loaders', image: '/images/categories/compact-track-loaders.png' },
  { id: 5, label: 'Mini Skid Steers', filter: 'Mini Skid Steers' },
  { id: 6, label: 'Skid Steer/CTL Attachments', filter: 'Skid Steer/CTL Attachments' },
  { id: 7, label: 'Trenchers', filter: 'Trenchers' },
  { id: 8, label: 'Ground Protection Mats', filter: 'Ground Protection Mats' },
  { id: 9, label: 'Wheel Loaders', filter: 'Wheel Loaders' },
  { id: 10, label: 'Dozers', filter: 'Dozers' },
  { id: 11, label: 'Tractors', filter: 'Tractors' },
  { id: 12, label: 'Tractor Attachments', filter: 'Tractor Attachments' },
  { id: 13, label: 'Track Dump Buggies', filter: 'Track Dump Buggies' },
  { id: 14, label: 'Trailers', filter: 'Trailers' },
  { id: 15, label: 'Rollers', filter: 'Rollers' },
  { id: 16, label: 'Compactors (Plate & Rammer)', filter: 'Compactors (Plate & Rammer)' },
  { id: 17, label: 'Boom Lifts (Towable)', filter: 'Boom Lifts (Towable)' },
  { id: 18, label: 'Boom Lifts (Self Propelled)', filter: 'Boom Lifts (Self Propelled)' },
  { id: 19, label: 'Rough Terrian Scissor Lifts', filter: 'Rough Terrian Scissor Lifts' },
  { id: 20, label: 'Scissor Lifts', filter: 'Scissor Lifts' },
  { id: 21, label: 'Telehandlers', filter: 'Telehandlers' },
  { id: 22, label: 'Chippers', filter: 'Chippers' },
  { id: 23, label: 'Stump Grinders', filter: 'Stump Grinders' },
  { id: 24, label: 'Wood Splitters', filter: 'Wood Splitters' },
  { id: 25, label: 'Turf Equipment', filter: 'Turf Equipment' },
  { id: 26, label: 'Concrete Equipment', filter: 'Concrete Equipment' },
  { id: 27, label: 'Saws', filter: 'Saws' },
  { id: 28, label: 'Air Compressors', filter: 'Air Compressors' },
  { id: 29, label: 'Hydraulic Tools', filter: 'Hydraulic Tools' },
  { id: 30, label: 'Air/Power Tools', filter: 'Air/Power Tools' },
  { id: 31, label: 'Pumps', filter: 'Pumps' },
  { id: 32, label: 'Light Towers', filter: 'Light Towers' },
  { id: 33, label: 'Augers', filter: 'Augers' },
  { id: 34, label: 'Generators', filter: 'Generators' },
  { id: 35, label: 'Miscellaneous Items', filter: 'Miscellaneous Items' }
];

const BRAND_PARTNERS = [
  { name: 'Wacker Neuson', slug: 'wacker-neuson', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-wacker-neuson.png' },
  { name: 'XCMG', slug: 'xcmg', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-xcmg.png' },
  { name: 'TYM Tractors', slug: 'tym-tractors', remote: '/images/brands/tym-tractors.png' },
  { name: 'IronCraft', slug: 'ironcraft', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-ironcraft.png' },
  { name: 'Morbark', slug: 'morbark', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-morbark.png' },
  { name: 'Toro', slug: 'toro', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-toro.png' },
  { name: 'Diamond C', slug: 'diamond-c', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-diamond-c.png' },
  { name: 'Leica', slug: 'leica', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-leica.png' },
  { name: 'Ideal Cargo', slug: 'ideal-cargo', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-ideal-cargo.png' },
  { name: 'Nifty Lift', slug: 'nifty-lift', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-nifty-lift.png' },
  { name: 'Stihl', slug: 'stihl', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-stihl.png' },
  { name: 'Genie', slug: 'genie', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-genie.png' },
  { name: 'CID Attachments', slug: 'cid-attachments', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-cid.png' },
  { name: 'Haulotte', slug: 'haulotte', remote: 'https://www.maineequipmentrentals.com/images/maineequipmentrentals-brand-haulotte.png' },
  { name: 'Komatsu', slug: 'komatsu', remote: '' },
  { name: 'Caterpillar', slug: 'caterpillar', remote: '' },
  { name: 'Vermeer', slug: 'vermeer', remote: '' }
];

const state = {
  equipment: [],
  settings: {},
  categoryImages: {},
  filters: {
    q: '',
    category: '',
    vehicleType: '',
    make: '',
    location: '',
    fuelType: '',
    sortBy: 'featured',
    page: 1,
    perPage: 15,
    moreExpanded: false
  },
  adminUser: null,
  adminSessionChecked: false,
  adminAllowedEmails: [],
  adminTab: 'crm',
  adminLeads: [],
  adminLeadsLoaded: false,
  adminSearch: '',
  adminCategory: '',
  adminStatus: '',
  adminSort: 'featured',
  adminPage: 1,
  adminPerPage: 25,
  adminSelectedIds: [],
  adminStorageStatus: null,
  adminLeadSearch: '',
  adminLeadStatus: '',
  adminLeadType: '',
  adminLeadBranch: '',
  adminTileSearch: '',
  adminTileFilter: '',
  adminAnalytics: null,
  adminAnalyticsLoaded: false,
  adminAnalyticsRange: '30d',
  adminWeeklyWindow: '12w',
  adminWeeklyChartMode: 'revenue',
  adminUnitTypeSort: 'revenue',
  adminUnitTypeSegment: 'all',
  adminUnitTypeChartMetric: 'revenue',
  adminEzrSankeyView: 'fleet_util',
  adminEzrSankeyMetric: 'revenue',
  adminSecondarySankeyView: 'journey',
  adminSankeyWeight: 'units',
  adminSankeyRight: 'tier',
  adminFunnelMode: 'journey',
  adminCatBarMode: 'daily',
  adminDemandSubTab: 'units',
  adminTrafficSubTab: 'channels',
  adminUtmPreset: 'meta_paid',
  adminUtmPath: '/',
  adminUtmCampaign: '',
  adminAnalyticsPreview: false,
  adminEzrPreview: false,
  adminCrm: null,
  adminCrmLoaded: false,
  adminCrmSubTab: 'customers',
  adminCrmSearch: '',
  adminCrmTypeFilter: '',
  adminCrmTierFilter: '',
  adminCrmSort: 'spend',
  adminCrmTaskFilter: 'open',
  adminCrmOrdersMode: 'orders',
  adminCrmOrderSearch: '',
  adminCrmOrderStatus: '',
  adminCrmAssetBranch: '',
  adminCrmAssetUnitType: '',
  adminCrmSelectedAccountId: null,
  adminCrmApplyFleet: true,
  adminCrmSyncPreset: '30d',
  adminCrmSyncFrom: '',
  adminCrmSyncTo: '',
  adminCrmSyncIncludeOrders: true,
  adminCrmSyncIncludeAssets: true,
  adminCrmSyncIncludeAccounts: true,
  adminCrmSyncIncludeRefs: true,
  adminCrmSyncCancelRequested: false,
  adminCrmSyncing: false,
  adminCrmSyncProgress: null
};

// First-party privacy-friendly visitor telemetry (zero cookies, zero PII, skips /admin)
function getAnalyticsSessionId() {
  try {
    let sid = sessionStorage.getItem('mer_sid');
    if (!sid) {
      sid = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem('mer_sid', sid);
    }
    return sid;
  } catch {
    return 'anon';
  }
}

function classifyTrafficAttribution(searchStr, referrerUrl, currentHostname) {
  const params = new URLSearchParams(searchStr || '');
  const utmSource = (params.get('utm_source') || '').trim().toLowerCase();
  const utmMedium = (params.get('utm_medium') || '').trim().toLowerCase();
  const utmCampaign = (params.get('utm_campaign') || params.get('utm_id') || '').trim().slice(0, 120);

  const hasGoogleClickId = Boolean(
    params.get('gclid') || params.get('gbraid') || params.get('wbraid') || params.get('gad_source')
  );
  const hasFbClickId = Boolean(params.get('fbclid'));
  const hasMsClickId = Boolean(params.get('msclkid'));
  const hasMetaPaidIds = Boolean(
    params.get('ad_id') ||
      params.get('adset_id') ||
      params.get('campaign_id') ||
      params.get('fb_ad_id') ||
      params.get('hsa_acc') ||
      params.get('hsa_cam')
  );

  let referrerDomain = '';
  if (referrerUrl) {
    try {
      const refHost = new URL(referrerUrl).hostname.toLowerCase().replace(/^www\./, '');
      const curHost = String(currentHostname || '').toLowerCase().replace(/^www\./, '');
      const isSelf =
        !refHost ||
        refHost === curHost ||
        refHost.endsWith('.merbuild.com') ||
        refHost === 'merbuild.com' ||
        refHost.endsWith('.maineequipmentrentals.com') ||
        refHost === 'maineequipmentrentals.com';
      if (!isSelf) referrerDomain = refHost;
    } catch {
      referrerDomain = '';
    }
  }

  const paidMediumRe = /(paid|cpc|ppc|cpm|ads|sponsored|display|pmax|retargeting|paidsocial|paid_social|paid-social|social_paid|fb_ads|meta_ads|adwords|sem)/i;
  const isPaidMedium = paidMediumRe.test(utmMedium);
  const isMetaSource =
    /^(facebook|fb|meta|instagram|ig|fb_ads|meta_ads|ig_ads|an|msg)$/i.test(utmSource) ||
    utmSource.includes('facebook') ||
    utmSource.includes('instagram') ||
    utmSource === 'meta';
  const isMetaDomain = /(^|\.)(facebook\.com|fb\.com|instagram\.com|threads\.net)$/i.test(referrerDomain);
  const isGoogleSource = utmSource.includes('google') || utmSource === 'adwords';
  const isGoogleDomain = /(^|\.)google\.[a-z.]+$/i.test(referrerDomain);
  const isBingYahoo =
    hasMsClickId ||
    /bing|yahoo|duckduckgo/i.test(utmSource) ||
    /(^|\.)(bing\.com|yahoo\.com|duckduckgo\.com)$/i.test(referrerDomain);
  const isEmailSms =
    /^(email|e-mail|newsletter|sms|text)$/i.test(utmMedium) ||
    /^(email|newsletter|mailchimp|klaviyo|constantcontact|sms|podium)$/i.test(utmSource);
  const isSr1 = utmSource.includes('sr1') || /(^|\.)sr1companies\.com$/i.test(referrerDomain);
  const isOtherSocial =
    /youtube|linkedin|tiktok|twitter|nextdoor|reddit|pinterest/i.test(utmSource) ||
    /(^|\.)(youtube\.com|youtu\.be|linkedin\.com|lnkd\.in|tiktok\.com|twitter\.com|x\.com|t\.co|nextdoor\.com|reddit\.com|pinterest\.com)$/i.test(
      referrerDomain
    );

  let source = 'Direct';
  if (hasGoogleClickId || (isGoogleSource && isPaidMedium)) {
    source = 'Google Paid';
  } else if (
    (isMetaSource && (isPaidMedium || /_ads$/i.test(utmSource) || hasMetaPaidIds)) ||
    (hasFbClickId && (isPaidMedium || hasMetaPaidIds)) ||
    (isMetaDomain && isPaidMedium)
  ) {
    source = 'Meta/FB Paid';
  } else if (isMetaSource || hasFbClickId || isMetaDomain) {
    source = 'Meta/FB Organic';
  } else if (isGoogleSource || isGoogleDomain) {
    source = 'Google Organic';
  } else if (isBingYahoo) {
    source = 'Bing/Yahoo';
  } else if (isEmailSms) {
    source = 'Email / SMS';
  } else if (isSr1) {
    source = 'SR1 Companies';
  } else if (isOtherSocial) {
    source = 'Other Social';
  } else if (utmMedium === 'referral' || (utmSource && utmSource !== 'direct') || referrerDomain) {
    source = 'Website Referral';
  }

  return {
    source,
    domain: referrerDomain,
    utm_source: utmSource.slice(0, 80),
    utm_medium: utmMedium.slice(0, 80),
    utm_campaign: utmCampaign
  };
}

function getAnalyticsAttribution() {
  const fallback = { source: 'Direct', domain: '', utm_source: '', utm_medium: '', utm_campaign: '' };
  try {
    const searchStr = window.location.search || '';
    const params = new URLSearchParams(searchStr);
    const hasFreshCampaignParams = Boolean(
      params.get('utm_source') ||
        params.get('utm_medium') ||
        params.get('utm_campaign') ||
        params.get('gclid') ||
        params.get('gbraid') ||
        params.get('wbraid') ||
        params.get('gad_source') ||
        params.get('fbclid') ||
        params.get('msclkid') ||
        params.get('ad_id') ||
        params.get('campaign_id')
    );

    let cached = null;
    const rawCached = sessionStorage.getItem('mer_attr_v2');
    if (rawCached) {
      try {
        cached = JSON.parse(rawCached);
      } catch {
        cached = null;
      }
    }

    const fresh = classifyTrafficAttribution(searchStr, document.referrer || '', window.location.hostname || '');

    // Always capture fresh ad/UTM campaign arrivals, or upgrade from Direct when external referrer arrives
    if (
      !cached ||
      hasFreshCampaignParams ||
      (cached.source === 'Direct' && fresh.source !== 'Direct')
    ) {
      sessionStorage.setItem('mer_attr_v2', JSON.stringify(fresh));
      return fresh;
    }
    return cached;
  } catch {
    return fallback;
  }
}

function getAnalyticsReferrerSource() {
  return getAnalyticsAttribution().source;
}

function getAnalyticsDeviceType() {
  const w = window.innerWidth || 1280;
  if (w < 768) return 'Mobile';
  if (w < 1024) return 'Tablet';
  return 'Desktop';
}

function trackAnalyticsEvent(eventType, details = {}) {
  try {
    const curPath = (window.location.pathname || '/').toLowerCase();
    if (curPath.startsWith('/admin')) return;
    const attr = getAnalyticsAttribution();
    const payload = JSON.stringify({
      session_id: getAnalyticsSessionId(),
      event_type: eventType,
      path: details.path || window.location.pathname || '/',
      category: details.category || '',
      equipment_id: details.equipment_id || null,
      equipment_title: details.equipment_title || '',
      label: details.label || '',
      referrer_source: attr.source,
      referrer_domain: attr.domain,
      utm_source: attr.utm_source,
      utm_medium: attr.utm_medium,
      utm_campaign: attr.utm_campaign,
      device_type: getAnalyticsDeviceType()
    });
    if (details.useBeacon && navigator.sendBeacon) {
      navigator.sendBeacon('/api/analytics/event', new Blob([payload], { type: 'application/json' }));
    } else {
      fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true
      }).catch(() => {});
    }
  } catch {
    // never interrupt UX
  }
}

// Format currency helper
function fmtMoney(val) {
  if (val === null || val === undefined || val === '') return 'Call';
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(raw, fallback = '/images/categories/cta1.svg') {
  if (!raw) return fallback;
  const val = String(raw).trim();
  if (val.startsWith('/') && !val.startsWith('//')) return val;
  try {
    const u = new URL(val);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    // invalid URL
  }
  return fallback;
}

const SAFE_RESUME_PREFIXES = [
  'data:application/pdf;base64,',
  'data:application/msword;base64,',
  'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,',
  'data:text/plain;base64,'
];

function isSafeResumeData(raw) {
  if (!raw || typeof raw !== 'string') return false;
  return SAFE_RESUME_PREFIXES.some((p) => raw.startsWith(p));
}

function adminFetch(url, options = {}) {
  const headers = {
    'X-Requested-With': 'MER-Admin',
    ...(options.headers || {})
  };
  return fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers
  });
}

function getCategoryTileImageInfo(cat) {
  const override = state.categoryImages && state.categoryImages[String(cat.id)];
  const fallbackSvg = `/images/categories/cta${cat.id}.svg`;
  if (override && override.url) {
    return {
      primaryUrl: sanitizeUrl(override.url, fallbackSvg),
      fallbackUrl: fallbackSvg,
      isCustom: true,
      source: override.source || 'upload'
    };
  }
  if (cat.image) {
    return {
      primaryUrl: sanitizeUrl(cat.image, fallbackSvg),
      fallbackUrl: fallbackSvg,
      isCustom: false,
      source: 'built-in'
    };
  }
  return {
    primaryUrl: `https://www.maineequipmentrentals.com/images/maineequipmentrentals-bg-cta${cat.id}.jpg`,
    fallbackUrl: fallbackSvg,
    isCustom: false,
    source: 'default'
  };
}

// Fetch initial data from API
async function loadInitialData() {
  try {
    const [eqRes, setRes, imgRes] = await Promise.all([
      fetch('/api/equipment'),
      fetch('/api/settings'),
      fetch('/api/category-images')
    ]);
    if (eqRes.ok) {
      const data = await eqRes.json();
      state.equipment = data.items || [];
    }
    if (setRes.ok) {
      const sData = await setRes.json();
      state.settings = sData.settings || {};
    }
    if (imgRes.ok) {
      const iData = await imgRes.json();
      state.categoryImages = iData.images || {};
    }
  } catch (err) {
    console.error('Error loading initial data:', err);
  }
}

function syncInventoryFiltersFromParams(params, categoryKey = 'category') {
  state.filters.q = params.get('q') || '';
  state.filters.category = params.get(categoryKey) || '';
  state.filters.vehicleType = params.get('vt') || '';
  state.filters.make = params.get('make') || '';
  state.filters.location = params.get('location') || '';
  state.filters.fuelType = params.get('fuel') || '';
  state.filters.sortBy = params.get('sort') || 'featured';
  state.filters.page = 1;
  state.filters.moreExpanded = Boolean(state.filters.fuelType);
}

// Normalize legacy DealerSpike paths into clean routes
function resolveRoute(pathname, search) {
  const params = new URLSearchParams(search || '');
  const p = pathname.toLowerCase();

  if (p === '/default.asp') {
    const page = (params.get('page') || '').toLowerCase();
    if (page === 'xinventorydetail') {
      const oid = params.get('id');
      return { view: 'detail', id: oid };
    }
    if (page === 'xinventorymap') {
      return { view: 'sitemap' };
    }
    syncInventoryFiltersFromParams(params, 'filter');
    return { view: 'inventory' };
  }

  if (p.includes('--why-rent')) return { view: 'why-rent' };
  if (p.includes('--xrentals') || p === '/reserve') return { view: 'reserve' };
  if (p.includes('--info') || p === '/about') return { view: 'about' };
  if (p.includes('--xcontact') || p === '/contact' || p === '/contactus') return { view: 'contact' };
  if (p.includes('--xcareers') || p === '/careers') return { view: 'careers' };
  if (p.includes('--hours-manchester') || p === '/locations/manchester') return { view: 'location-branch', branch: 'manchester' };
  if (p.includes('--hours-hermon') || p === '/locations/hermon') return { view: 'location-branch', branch: 'hermon' };
  if (p.includes('--locations') || p === '/locations') return { view: 'locations' };
  if (p.includes('--xterms') || p === '/terms') return { view: 'terms' };
  if (p === '/privacy-policy') return { view: 'privacy-policy' };
  if (p.includes('--privacyrequest') || p === '/privacy-request') return { view: 'privacy-request' };
  if (p.includes('--accessibility') || p === '/accessibility') return { view: 'accessibility' };
  if (p === '/sitemap') return { view: 'sitemap' };
  if (p === '/price-sheet') return { view: 'price-sheet' };
  if (p === '/admin') return { view: 'admin' };

  if (p.startsWith('/inventory/')) {
    const id = pathname.split('/')[2];
    return { view: 'detail', id };
  }
  if (p === '/inventory') {
    syncInventoryFiltersFromParams(params, 'category');
    return { view: 'inventory' };
  }

  return { view: 'home' };
}

function navigateTo(url, push = true) {
  if (push) {
    window.history.pushState({}, '', url);
  }
  const parsed = new URL(url, window.location.origin);
  const route = resolveRoute(parsed.pathname, parsed.search);
  renderView(route);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const nav = document.getElementById('main-nav');
  if (nav) nav.classList.remove('open');
}

// =========================================================
// VIEW RENDERERS
// =========================================================

let heroCarouselTimer = null;

function stopHeroCarousel() {
  if (heroCarouselTimer) {
    window.clearInterval(heroCarouselTimer);
    heroCarouselTimer = null;
  }
}

function renderView(route) {
  const root = document.getElementById('app-root');
  if (!root) return;
  stopHeroCarousel();

  switch (route.view) {
    case 'home':
      document.title = 'Equipment Rentals in Maine | Maine Equipment Rentals';
      root.innerHTML = renderHomeView();
      bindHomeEvents();
      break;
    case 'inventory':
      document.title = 'Heavy Equipment Rentals in Hermon & Manchester, ME | Maine Equipment Rentals';
      root.innerHTML = renderInventoryView();
      bindInventoryEvents();
      break;
    case 'detail':
      root.innerHTML = renderDetailView(route.id);
      bindDetailEvents(route.id);
      break;
    case 'why-rent':
      document.title = 'Maine Equipment Rentals Rental Department | Why Rent';
      root.innerHTML = renderWhyRentView();
      break;
    case 'reserve':
      document.title = 'Rental Reservation Inquiry | Maine Equipment Rentals';
      root.innerHTML = renderReserveView();
      bindStandardForm('reserve-form', 'reservation');
      break;
    case 'about':
      document.title = 'About Maine Equipment Rentals | Manchester & Hermon, ME';
      root.innerHTML = renderAboutView();
      bindStandardForm('about-contact-form', 'contact');
      break;
    case 'contact':
      document.title = 'Contact Us | Maine Equipment Rentals | Manchester & Hermon';
      root.innerHTML = renderContactView();
      bindStandardForm('contact-page-form', 'contact');
      break;
    case 'locations':
      document.title = 'Hours & Locations | Maine Equipment Rentals';
      root.innerHTML = renderLocationsOverview();
      bindLocationsEvents();
      break;
    case 'location-branch':
      root.innerHTML = renderBranchLocationView(route.branch);
      bindLocationsEvents();
      break;
    case 'careers':
      document.title = 'Careers | Maine Equipment Rentals';
      root.innerHTML = renderCareersView();
      bindStandardForm('careers-form', 'careers');
      break;
    case 'price-sheet':
      document.title = 'Rental Price Sheet | Maine Equipment Rentals';
      root.innerHTML = renderPriceSheetView();
      break;
    case 'terms':
      document.title = 'Terms of Use | Maine Equipment Rentals';
      root.innerHTML = renderTermsView();
      break;
    case 'privacy-policy':
      document.title = 'Privacy Policy | Maine Equipment Rentals';
      root.innerHTML = renderPrivacyPolicyView();
      break;
    case 'privacy-request':
      document.title = 'Privacy Request | Maine Equipment Rentals';
      root.innerHTML = renderPrivacyRequestView();
      bindStandardForm('privacy-request-form', 'privacy');
      break;
    case 'accessibility':
      document.title = 'Accessibility Statement | Maine Equipment Rentals';
      root.innerHTML = renderAccessibilityView();
      break;
    case 'sitemap':
      document.title = 'Site Map | Maine Equipment Rentals';
      root.innerHTML = renderSitemapView();
      break;
    case 'admin':
      document.title = 'Admin Portal | Maine Equipment Rentals';
      renderAdminView(root);
      return;
    default:
      root.innerHTML = renderHomeView();
      bindHomeEvents();
  }

  // Record first-party pageview & high-intent detail/price-sheet telemetry
  const curPath = window.location.pathname || '/';
  if (route.view === 'detail') {
    const unit = state.equipment.find(
      (u) => String(u.id) === String(route.id) || String(u.legacy_oid) === String(route.id)
    );
    trackAnalyticsEvent('pageview', { path: curPath, category: unit ? unit.category : '' });
    if (unit) {
      trackAnalyticsEvent('unit_view', {
        path: curPath,
        category: unit.category || '',
        equipment_id: unit.id,
        equipment_title: unit.title || ''
      });
    }
  } else if (route.view === 'inventory') {
    trackAnalyticsEvent('pageview', { path: curPath, category: state.filters.category || '' });
  } else if (route.view === 'price-sheet') {
    trackAnalyticsEvent('pageview', { path: curPath });
    trackAnalyticsEvent('price_sheet_click', { path: curPath, label: 'Interactive Price Sheet' });
  } else {
    trackAnalyticsEvent('pageview', { path: curPath });
  }
}

// 1. HOME VIEW
function renderHomeView() {
  const tilesHtml = HOMEPAGE_CATEGORIES.map((cat) => {
    const info = getCategoryTileImageInfo(cat);
    return `
      <li class="cta-tile" data-category="${escapeHtml(cat.filter)}" role="button" tabindex="0" title="${escapeHtml(cat.label)} for rent in Manchester and Hermon, ME">
        <div class="cta-tile-bg" style="background-image: url('${escapeHtml(info.primaryUrl)}'), url('${escapeHtml(info.fallbackUrl)}');"></div>
        <div class="cta-tile-text">
          <span class="cta-first-line">Browse</span>
          <span class="cta-second-line">${escapeHtml(cat.label)}</span>
        </div>
      </li>
    `;
  }).join('');

  const brandsHtml = BRAND_PARTNERS.map((b) => {
    const localImg = `/images/brands/${b.slug}.svg`;
    const imgSrc = sanitizeUrl(b.remote || localImg, localImg);
    return `
      <div class="brand-card" data-make="${escapeHtml(b.name)}" role="button" tabindex="0" title="${escapeHtml(b.name)} rentals in Manchester and Hermon, ME">
        <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(b.name)}" data-fallback-src="${escapeHtml(localImg)}" />
      </div>
    `;
  }).join('');

  return `
    <!-- HERO SECTION -->
    <section class="hero-section" id="hero-carousel" aria-roledescription="carousel" aria-label="Maine Equipment Rentals Yard Showcase">
      <div class="hero-slides">
        <div class="hero-slide is-active" data-slide-index="0" style="background-image: url('/images/hero/hero-yard-1.jpg'), url('/images/hero-yard-aerial.svg');" role="group" aria-roledescription="slide" aria-label="1 of 2"></div>
        <div class="hero-slide" data-slide-index="1" style="background-image: url('/images/hero/hero-yard-2.jpg'), url('/images/hero-yard-aerial.svg');" role="group" aria-roledescription="slide" aria-label="2 of 2" aria-hidden="true"></div>
      </div>

      <button type="button" class="hero-carousel-arrow hero-carousel-arrow--prev" id="hero-prev-btn" aria-label="Previous hero photo">
        <span class="hero-arrow-dot" aria-hidden="true">&#8249;</span>
      </button>
      <button type="button" class="hero-carousel-arrow hero-carousel-arrow--next" id="hero-next-btn" aria-label="Next hero photo">
        <span class="hero-arrow-dot" aria-hidden="true">&#8250;</span>
      </button>

      <div class="hero-content">
        <h2 class="hero-title">EQUIPMENT RENTALS</h2>
        <form class="hero-search-form" id="hero-search-form" role="search">
          <input
            type="search"
            id="hero-search-input"
            class="hero-search-input"
            placeholder="Search Inventory..."
            aria-label="Search Inventory"
          />
          <button type="submit" class="hero-search-btn" aria-label="Search">🔍</button>
        </form>
      </div>

      <div class="hero-carousel-dots" role="tablist" aria-label="Choose hero photo">
        <button type="button" class="hero-carousel-dot is-active" data-slide-to="0" role="tab" aria-selected="true" aria-label="Show photo 1"></button>
        <button type="button" class="hero-carousel-dot" data-slide-to="1" role="tab" aria-selected="false" aria-label="Show photo 2"></button>
      </div>
    </section>

    <!-- 35 CATEGORY TILES GRID -->
    <section class="index-ctas-wrapper" aria-label="Equipment Rental Categories">
      <div class="index-ctas">
        <ul class="index-ctas-grid">
          ${tilesHtml}
        </ul>
      </div>
    </section>

    <!-- AUTHORIZED BRANDS SHOWCASE -->
    <section class="brands-section" aria-label="Equipment Brands">
      <div class="brands-container">
        <h3 class="brands-heading">Industry-Leading Rental &amp; Dealer Brands — Click Any Brand to Filter Inventory</h3>
        <div class="brands-track">
          ${brandsHtml}
        </div>
      </div>
    </section>

    <!-- WELCOME TO MAINE EQUIPMENT RENTALS -->
    <section class="welcome-section">
      <div class="welcome-inner">
        <h1 class="welcome-h1">Maine Equipment Rentals</h1>
        <p class="welcome-subtitle">Fast Delivery To All Of Maine &amp; New Hampshire</p>
        <p class="welcome-body">
          At Maine Equipment Rentals, we make it easy to get the job done -big or small. From contractors tackling major builds to homeowners working on weekend projects, we’re here with the right equipment, exactly when you need it. With statewide delivery in Maine and New Hampshire, an expanding fleet of well-maintained machines, and a dedicated team ready to help, we keep your projects moving forward. From excavators and loaders to aerial lifts and specialty attachments, you’ll find the best brands and the support you deserve — all at competitive rates.
        </p>
        <div class="welcome-actions">
          <a href="/inventory" data-nav="/inventory" class="btn-red">Browse All Rental Equipment</a>
          <a href="/about" data-nav="/about" class="btn-primary-dark">About Us</a>
          <a href="/price-sheet" data-nav="/price-sheet" class="btn-primary-dark">View Full Price Sheet</a>
        </div>
      </div>
    </section>
  `;
}

function bindHomeEvents() {
  const carousel = document.getElementById('hero-carousel');
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('.hero-slide'));
    const dots = Array.from(carousel.querySelectorAll('.hero-carousel-dot'));
    const prevBtn = document.getElementById('hero-prev-btn');
    const nextBtn = document.getElementById('hero-next-btn');
    let currentIndex = 0;
    let isHovered = false;
    const INTERVAL_MS = 5000;

    const showSlide = (nextIdx) => {
      if (!slides.length) return;
      currentIndex = (nextIdx + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const active = i === currentIndex;
        slide.classList.toggle('is-active', active);
        if (active) {
          slide.removeAttribute('aria-hidden');
        } else {
          slide.setAttribute('aria-hidden', 'true');
        }
      });
      dots.forEach((dot, i) => {
        const active = i === currentIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    };

    const startAutoRotate = () => {
      stopHeroCarousel();
      if (isHovered || slides.length < 2) return;
      heroCarouselTimer = window.setInterval(() => {
        if (!document.body.contains(carousel)) {
          stopHeroCarousel();
          return;
        }
        showSlide(currentIndex + 1);
      }, INTERVAL_MS);
    };

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        showSlide(currentIndex - 1);
        startAutoRotate();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        showSlide(currentIndex + 1);
        startAutoRotate();
      });
    }
    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const target = parseInt(dot.getAttribute('data-slide-to'), 10);
        if (!Number.isNaN(target)) {
          showSlide(target);
          startAutoRotate();
        }
      });
    });

    carousel.addEventListener('mouseenter', () => {
      isHovered = true;
      stopHeroCarousel();
    });
    carousel.addEventListener('mouseleave', () => {
      isHovered = false;
      startAutoRotate();
    });

    startAutoRotate();
  }

  const searchForm = document.getElementById('hero-search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('hero-search-input').value.trim();
      if (q) trackAnalyticsEvent('search', { path: '/', label: q });
      navigateTo(q ? `/inventory?q=${encodeURIComponent(q)}` : '/inventory');
    });
  }

  document.querySelectorAll('.cta-tile').forEach((tile) => {
    const handler = () => {
      const cat = tile.getAttribute('data-category');
      trackAnalyticsEvent('category_click', { path: '/', category: cat, label: cat });
      navigateTo(`/inventory?category=${encodeURIComponent(cat)}`);
    };
    tile.addEventListener('click', handler);
    tile.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler();
      }
    });
  });

  document.querySelectorAll('.brand-card').forEach((card) => {
    const handler = () => {
      const make = card.getAttribute('data-make');
      trackAnalyticsEvent('brand_click', { path: '/', label: make });
      navigateTo(`/inventory?make=${encodeURIComponent(make)}`);
    };
    card.addEventListener('click', handler);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler();
      }
    });
  });
}

// 2. INVENTORY CATALOG VIEW
function getFilteredEquipment() {
  const f = state.filters;
  let list = [...state.equipment];

  if (f.q) {
    const qLower = f.q.toLowerCase();
    list = list.filter((item) =>
      [item.title, item.make, item.model, item.category, item.subcategory, item.summary_specs, item.stock_number]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(qLower))
    );
  }

  if (f.category) {
    const cLower = f.category.trim().toLowerCase();
    list = list.filter((item) => (item.category || '').trim().toLowerCase() === cLower);
  }

  if (f.vehicleType) {
    const vtLower = f.vehicleType.toLowerCase();
    list = list.filter((item) => (item.vehicle_type || '').toLowerCase().includes(vtLower));
  }

  if (f.make) {
    const mLower = f.make.toLowerCase();
    list = list.filter((item) => (item.make || '').toLowerCase().includes(mLower));
  }

  if (f.fuelType) {
    const fuelLower = f.fuelType.toLowerCase();
    list = list.filter((item) => (item.fuel_type || '').toLowerCase() === fuelLower);
  }

  // Sort
  if (f.sortBy === 'price-asc') {
    list.sort((a, b) => (a.daily_rate || 99999) - (b.daily_rate || 99999));
  } else if (f.sortBy === 'price-desc') {
    list.sort((a, b) => (b.daily_rate || 0) - (a.daily_rate || 0));
  } else if (f.sortBy === 'make') {
    list.sort((a, b) => (a.make || '').localeCompare(b.make || ''));
  } else if (f.sortBy === 'hp') {
    list.sort((a, b) => parseFloat(b.horsepower || 0) - parseFloat(a.horsepower || 0));
  } else if (f.sortBy === 'stock') {
    list.sort((a, b) => String(a.stock_number || '').localeCompare(String(b.stock_number || '')));
  }

  return list;
}

function renderInventoryView() {
  const filtered = getFilteredEquipment();
  const totalUnits = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalUnits / state.filters.perPage));
  if (state.filters.page > totalPages) state.filters.page = 1;

  const startIdx = (state.filters.page - 1) * state.filters.perPage;
  const pageItems = filtered.slice(startIdx, startIdx + state.filters.perPage);

  // Extract unique options from catalog
  const allCategories = [...new Set([
    ...HOMEPAGE_CATEGORIES.map((c) => c.label),
    ...state.equipment.map((e) => e.category).filter(Boolean)
  ])].sort();

  const allVehicleTypes = [...new Set(state.equipment.map((e) => e.vehicle_type).filter(Boolean))].sort();
  const allMakes = [...new Set(state.equipment.map((e) => e.make).filter(Boolean))].sort();
  const allFuels = [...new Set(state.equipment.map((e) => e.fuel_type).filter(Boolean))].sort();

  // Active filter pills
  const pills = [];
  if (state.filters.q) pills.push({ key: 'q', label: `Search: "${state.filters.q}"` });
  if (state.filters.category) pills.push({ key: 'category', label: `Category: ${state.filters.category}` });
  if (state.filters.vehicleType) pills.push({ key: 'vehicleType', label: `Type: ${state.filters.vehicleType}` });
  if (state.filters.make) pills.push({ key: 'make', label: `Make: ${state.filters.make}` });
  if (state.filters.fuelType) pills.push({ key: 'fuelType', label: `Fuel: ${state.filters.fuelType}` });

  const pillsHtml = pills.length
    ? `<div class="active-filters-bar">
        ${pills.map((p) => `<span class="filter-pill">${escapeHtml(p.label)} <button type="button" data-clear-filter="${p.key}" aria-label="Remove filter">&times;</button></span>`).join('')}
      </div>`
    : '';

  const cardsHtml = pageItems.length === 0
    ? `<div style="padding: 48px; text-align: center; background: #f8fafc; border: 1px solid #e2e8f0;">
        <h3 style="margin: 0 0 10px; font-size: 22px;">No equipment matched your current filters.</h3>
        <p style="color: #555; margin-bottom: 18px;">Try clearing one or more filters or call us at <strong>207-621-2160</strong> (Manchester) or <strong>207-605-0320</strong> (Hermon).</p>
        <button type="button" class="btn-red" id="empty-reset-btn">Reset All Filters</button>
      </div>`
    : pageItems.map((unit) => renderUnitCard(unit)).join('');

  return `
    <div class="page-container">
      <div class="catalog-header">
        <h1>Heavy Equipment Rentals in Hermon &amp; Manchester, ME</h1>
        <p class="catalog-intro">
          Find the perfect equipment rentals for your next project at Maine Equipment Rentals in Manchester &amp; Hermon, ME. Our wide range of heavy equipment is ideal for construction, landscaping, and more. We are here to ensure you have the right equipment for every job. Our knowledgeable team is ready to assist you with choosing the best heavy equipment to suit your needs. For inquiries, <a href="/contact" data-nav="/contact">contact us</a> or call us at <a href="tel:2076212160">207-621-2160</a>.
        </p>
      </div>

      <!-- FILTER PANEL (Matches DealerSpike Toolbar + Instant Filtering) -->
      <div class="filter-panel">
        <div class="filter-row-top">
          <div class="filter-search-group">
            <input
              type="search"
              id="inv-search-input"
              placeholder="Search by model, category, spec, or stock #..."
              value="${escapeHtml(state.filters.q)}"
              aria-label="Enter Search Query"
            />
            <button type="button" id="inv-search-btn" aria-label="Submit Search">🔍</button>
          </div>

          <div class="filter-sort-group">
            <select id="inv-sort-select" class="filter-select" aria-label="Sort Inventory Results">
              <option value="featured" ${state.filters.sortBy === 'featured' ? 'selected' : ''}>(Sort By) Featured</option>
              <option value="price-asc" ${state.filters.sortBy === 'price-asc' ? 'selected' : ''}>Daily Rate: Low to High</option>
              <option value="price-desc" ${state.filters.sortBy === 'price-desc' ? 'selected' : ''}>Daily Rate: High to Low</option>
              <option value="make" ${state.filters.sortBy === 'make' ? 'selected' : ''}>Brand / Make (A-Z)</option>
              <option value="hp" ${state.filters.sortBy === 'hp' ? 'selected' : ''}>Horsepower (High-Low)</option>
              <option value="stock" ${state.filters.sortBy === 'stock' ? 'selected' : ''}>Stock Number</option>
            </select>
          </div>

          <div class="pagination-bar">
            <button type="button" class="page-arrow-btn" id="page-prev-btn" ${state.filters.page <= 1 ? 'disabled' : ''} aria-label="Previous Page">&#9664;</button>
            <span>Page: ${state.filters.page} of ${totalPages} (${totalUnits} units)</span>
            <button type="button" class="page-arrow-btn" id="page-next-btn" ${state.filters.page >= totalPages ? 'disabled' : ''} aria-label="Next Page">&#9654;</button>
          </div>

          <div class="filter-actions-group">
            <button type="button" class="btn-filter-dark" id="toggle-more-filters-btn">
              More &#9662;
            </button>
            <button type="button" class="btn-filter-dark" id="reset-filters-btn">
              Reset &#8635;
            </button>
          </div>
        </div>

        <div class="filter-row-dropdowns">
          <select id="filter-vt" class="filter-select" aria-label="Filter by Vehicle Type">
            <option value="">(All Vehicle Types)</option>
            ${allVehicleTypes.map((vt) => `<option value="${escapeHtml(vt)}" ${state.filters.vehicleType.toLowerCase() === vt.toLowerCase() ? 'selected' : ''}>${escapeHtml(vt)}</option>`).join('')}
          </select>

          <select id="filter-category" class="filter-select" aria-label="Filter by Category">
            <option value="">(All Categories)</option>
            ${allCategories.map((c) => `<option value="${escapeHtml(c)}" ${state.filters.category.toLowerCase() === c.toLowerCase() ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>

          <select id="filter-make" class="filter-select" aria-label="Filter by Make">
            <option value="">(All Makes)</option>
            ${allMakes.map((m) => `<option value="${escapeHtml(m)}" ${state.filters.make.toLowerCase() === m.toLowerCase() ? 'selected' : ''}>${escapeHtml(m)}</option>`).join('')}
          </select>
        </div>

        <div class="filter-row-more ${state.filters.moreExpanded ? 'expanded' : ''}" id="more-filters-row">
          <select id="filter-fuel" class="filter-select" aria-label="Filter by Fuel Type">
            <option value="">(All Fuel Types)</option>
            ${allFuels.map((fl) => `<option value="${escapeHtml(fl)}" ${state.filters.fuelType.toLowerCase() === fl.toLowerCase() ? 'selected' : ''}>${escapeHtml(fl)}</option>`).join('')}
          </select>
          <a href="/fckimages/pdf/New-Upgraded-Price-list-7-27-2026.pdf" target="_blank" rel="noopener" class="btn-filter-dark" style="justify-content:center;">
            📄 Download Printable Price Sheet PDF
          </a>
          <a href="/reserve" data-nav="/reserve" class="btn-red" style="padding: 9px 16px; font-size: 14px;">
            📅 Request Multi-Machine Jobsite Quote
          </a>
        </div>

        ${pillsHtml}
      </div>

      <!-- INVENTORY CARDS LIST -->
      <div class="inventory-list">
        ${cardsHtml}
      </div>
    </div>
  `;
}

function renderUnitCard(unit) {
  const detailUrl = `/inventory/${unit.id}`;
  const specRows = [
    ['Condition:', unit.condition || 'Rental'],
    ['Stock:', unit.stock_number || '—'],
    ['Fuel Type:', unit.fuel_type || '—'],
    ['Horsepower:', unit.horsepower || '—'],
    ['Daily Rate:', `$${fmtMoney(unit.daily_rate)}`],
    ['Weekly Rate:', `$${fmtMoney(unit.weekly_rate)}`],
    ['Weekend Rate:', `$${fmtMoney(unit.weekend_rate)}`],
    ['Monthly Rate:', `$${fmtMoney(unit.monthly_rate)}`]
  ];
  if (unit.weight) specRows.push(['Weight:', unit.weight]);
  if (unit.lift_capacity) specRows.push(['Lift Capacity:', unit.lift_capacity]);
  if (unit.engine) specRows.push(['Engine:', unit.engine]);
  if (unit.drive) specRows.push(['Drive:', unit.drive]);

  const galleryPhotos = getUnitGalleryPhotos(unit);
  const coverUrl = galleryPhotos[0]?.url || sanitizeUrl(unit.image_url, '/images/categories/cta1.svg');
  const photoCount = galleryPhotos.length;

  return `
    <article class="unit-card" data-unit-id="${unit.id}">
      <div class="unit-media-col">
        <a href="${detailUrl}" data-nav="${detailUrl}" class="unit-img-wrap">
          ${unit.is_new ? '<span class="unit-badge-new">New</span>' : ''}
          ${photoCount > 1 ? `<span class="unit-photo-count-badge" title="${photoCount} photos available">📷 ${photoCount}</span>` : ''}
          <img
            src="${escapeHtml(coverUrl)}"
            alt="${escapeHtml(unit.title)} Maine"
            loading="lazy"
            data-fallback-equipment="1"
          />
        </a>
        <a href="${detailUrl}" data-nav="${detailUrl}" class="unit-more-info-bar">
          <span class="info-icon-circle">i</span> MORE INFO
        </a>
      </div>

      <div class="unit-main-col">
        <div class="unit-top-split">
          <div>
            <h2 class="unit-title">
              <a href="${detailUrl}" data-nav="${detailUrl}">${escapeHtml(unit.title)}</a>
            </h2>
            ${unit.summary_specs && unit.summary_specs.trim() ? `<p class="unit-summary-specs">${escapeHtml(unit.summary_specs)}</p>` : ''}

            <div class="unit-specs-grid">
              ${specRows.map(([lbl, val]) => `
                <div class="spec-pair">
                  <span class="spec-label">${escapeHtml(lbl)}</span>
                  <span class="spec-val">${escapeHtml(val)}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="unit-rates-col">
            <button type="button" class="click-quote-link" data-open-lead="quote" data-unit-id="${unit.id}">
              Click for Quote!
            </button>
            <div class="rate-line">Daily: ${fmtMoney(unit.daily_rate)}</div>
            <div class="rate-line">Weekly: ${fmtMoney(unit.weekly_rate)}</div>
            <div class="rate-line">Weekend: ${fmtMoney(unit.weekend_rate)}</div>
            <div class="rate-line">Monthly: ${fmtMoney(unit.monthly_rate)}</div>
            <div class="unit-brand-badge">${escapeHtml(unit.make)}</div>
          </div>
        </div>

        <div class="unit-actions-bar">
          <button type="button" class="unit-action-btn" data-open-lead="availability" data-unit-id="${unit.id}">
            <span>📅</span> CHECK AVAILABILITY
          </button>
          <button type="button" class="unit-action-btn" data-open-lead="contact" data-unit-id="${unit.id}">
            <span>✉️</span> CONTACT US
          </button>
          <a href="${detailUrl}" data-nav="${detailUrl}" class="unit-action-btn unit-action-btn--primary">
            <span>⚙️</span> VIEW DETAILS
          </a>
        </div>
      </div>
    </article>
  `;
}

function bindInventoryEvents() {
  const searchInput = document.getElementById('inv-search-input');
  const searchBtn = document.getElementById('inv-search-btn');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.filters.q = e.target.value;
      state.filters.page = 1;
      renderView({ view: 'inventory' });
      const newInput = document.getElementById('inv-search-input');
      if (newInput) {
        newInput.focus();
        newInput.setSelectionRange(newInput.value.length, newInput.value.length);
      }
    });
  }
  if (searchBtn) {
    searchBtn.addEventListener('click', () => {
      state.filters.page = 1;
      renderView({ view: 'inventory' });
    });
  }

  const bindSelect = (id, key) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', (e) => {
        state.filters[key] = e.target.value;
        state.filters.page = 1;
        renderView({ view: 'inventory' });
      });
    }
  };

  bindSelect('inv-sort-select', 'sortBy');
  bindSelect('filter-vt', 'vehicleType');
  bindSelect('filter-category', 'category');
  bindSelect('filter-make', 'make');
  bindSelect('filter-fuel', 'fuelType');

  const prevBtn = document.getElementById('page-prev-btn');
  const nextBtn = document.getElementById('page-next-btn');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (state.filters.page > 1) {
        state.filters.page--;
        renderView({ view: 'inventory' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.filters.page++;
      renderView({ view: 'inventory' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const moreBtn = document.getElementById('toggle-more-filters-btn');
  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      state.filters.moreExpanded = !state.filters.moreExpanded;
      renderView({ view: 'inventory' });
    });
  }

  const resetAll = () => {
    state.filters = {
      q: '',
      category: '',
      vehicleType: '',
      make: '',
      location: '',
      fuelType: '',
      sortBy: 'featured',
      page: 1,
      perPage: 15,
      moreExpanded: false
    };
    window.history.replaceState({}, '', '/inventory');
    renderView({ view: 'inventory' });
  };

  const resetBtn = document.getElementById('reset-filters-btn');
  const emptyResetBtn = document.getElementById('empty-reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', resetAll);
  if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetAll);

  document.querySelectorAll('[data-clear-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-clear-filter');
      state.filters[k] = '';
      state.filters.page = 1;
      renderView({ view: 'inventory' });
    });
  });

  bindLeadButtons();
}

function getUnitGalleryPhotos(unit) {
  if (!unit) return [{ id: null, url: '/images/categories/cta1.svg', caption: '', is_primary: true }];
  if (Array.isArray(unit.photos) && unit.photos.length > 0) {
    return unit.photos.map((p, idx) => ({
      ...p,
      url: sanitizeUrl(p.url, '/images/categories/cta1.svg'),
      caption: p.caption || '',
      is_primary: idx === 0 ? true : Boolean(p.is_primary)
    }));
  }
  return [
    {
      id: null,
      url: sanitizeUrl(unit.image_url, '/images/categories/cta1.svg'),
      caption: '',
      is_primary: true
    }
  ];
}

function openPhotoLightbox(photos, startIndex = 0, unitTitle = '') {
  if (!Array.isArray(photos) || photos.length === 0) return;
  let idx = Math.max(0, Math.min(startIndex, photos.length - 1));

  const existing = document.getElementById('mer-photo-lightbox');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'mer-photo-lightbox';
  overlay.className = 'mer-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', unitTitle ? `${unitTitle} photo viewer` : 'Photo viewer');

  const renderLightbox = () => {
    const p = photos[idx] || photos[0];
    const hasMulti = photos.length > 1;
    overlay.innerHTML = `
      <div class="mer-lightbox-topbar">
        <div class="mer-lightbox-title">
          <strong>${escapeHtml(unitTitle || 'Equipment Photo')}</strong>
          ${hasMulti ? `<span class="mer-lightbox-counter">${idx + 1} / ${photos.length}</span>` : ''}
        </div>
        <button type="button" class="mer-lightbox-close" id="mer-lb-close" aria-label="Close photo viewer">&times;</button>
      </div>
      <div class="mer-lightbox-stage">
        ${hasMulti ? `<button type="button" class="mer-lightbox-nav mer-lightbox-nav--prev" id="mer-lb-prev" aria-label="Previous photo">&#8249;</button>` : ''}
        <img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.caption || unitTitle || 'Equipment photo')}" class="mer-lightbox-img" data-fallback-equipment="1" />
        ${hasMulti ? `<button type="button" class="mer-lightbox-nav mer-lightbox-nav--next" id="mer-lb-next" aria-label="Next photo">&#8250;</button>` : ''}
      </div>
      ${p.caption ? `<div class="mer-lightbox-caption">${escapeHtml(p.caption)}</div>` : ''}
      ${hasMulti ? `
        <div class="mer-lightbox-thumbs">
          ${photos.map((item, i) => `
            <button type="button" class="mer-lightbox-thumb ${i === idx ? 'active' : ''}" data-lb-idx="${i}" aria-label="View photo ${i + 1}">
              <img src="${escapeHtml(item.url)}" alt="" data-fallback-equipment="1" />
            </button>
          `).join('')}
        </div>
      ` : ''}
    `;

    const closeBtn = overlay.querySelector('#mer-lb-close');
    if (closeBtn) closeBtn.addEventListener('click', close);
    const prevBtn = overlay.querySelector('#mer-lb-prev');
    if (prevBtn) prevBtn.addEventListener('click', () => { idx = (idx - 1 + photos.length) % photos.length; renderLightbox(); });
    const nextBtn = overlay.querySelector('#mer-lb-next');
    if (nextBtn) nextBtn.addEventListener('click', () => { idx = (idx + 1) % photos.length; renderLightbox(); });
    overlay.querySelectorAll('[data-lb-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        idx = Number(btn.getAttribute('data-lb-idx')) || 0;
        renderLightbox();
      });
    });
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (photos.length > 1 && e.key === 'ArrowLeft') {
      e.preventDefault();
      idx = (idx - 1 + photos.length) % photos.length;
      renderLightbox();
    } else if (photos.length > 1 && e.key === 'ArrowRight') {
      e.preventDefault();
      idx = (idx + 1) % photos.length;
      renderLightbox();
    }
  };

  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    overlay.remove();
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.classList.contains('mer-lightbox-stage')) {
      close();
    }
  });

  document.addEventListener('keydown', onKeyDown);
  document.body.appendChild(overlay);
  renderLightbox();
}

// 3. EQUIPMENT DETAIL VIEW (Matches step_49_media_0.png + Multi-Photo Gallery)
function renderDetailView(idOrOid) {
  const unit = state.equipment.find(
    (u) => String(u.id) === String(idOrOid) || String(u.legacy_oid) === String(idOrOid)
  ) || state.equipment[0];

  if (!unit) {
    return `<div class="page-container"><h2>Equipment not found</h2><a href="/inventory" data-nav="/inventory" class="btn-red">Back to Inventory</a></div>`;
  }

  document.title = `${unit.title} ${unit.stock_number || ''} | Maine Equipment Rentals`;
  const photos = getUnitGalleryPhotos(unit);
  const firstPhoto = photos[0];
  const hasMulti = photos.length > 1;

  const extraSpecs = [
    ['Make', unit.make],
    ['Model', unit.model],
    ['Year', unit.year],
    ['Stock #', unit.stock_number],
    ['Fuel Type', unit.fuel_type],
    ['Engine', unit.engine],
    ['Horsepower', unit.horsepower],
    ['Operating Weight', unit.weight],
    ['Lift / Load Capacity', unit.lift_capacity],
    ['Drive', unit.drive],
    ['Transmission', unit.transmission],
    ['Displacement', unit.displacement]
  ].filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== '');

  return `
    <div class="page-container">
      <div class="detail-header-row">
        <button type="button" class="detail-back-btn" id="detail-back-btn">&#9664; Back</button>
        <h1>${escapeHtml(unit.title)}</h1>
      </div>
      <p class="detail-subspecs">${escapeHtml(unit.summary_specs || '')}</p>

      <div class="detail-main-grid">
        <div class="detail-gallery" data-detail-unit-id="${unit.id}">
          <div class="detail-photo-box">
            <img
              id="detail-main-photo"
              src="${escapeHtml(firstPhoto.url)}"
              alt="${escapeHtml(firstPhoto.caption || unit.title)}"
              data-fallback-equipment="1"
              title="Click to view full size"
            />
            ${hasMulti ? `
              <button type="button" class="detail-gallery-arrow detail-gallery-arrow--prev" id="detail-photo-prev" aria-label="Previous photo">&#8249;</button>
              <button type="button" class="detail-gallery-arrow detail-gallery-arrow--next" id="detail-photo-next" aria-label="Next photo">&#8250;</button>
              <span class="detail-gallery-counter" id="detail-photo-counter">1 / ${photos.length}</span>
            ` : ''}
            <button type="button" class="detail-gallery-zoom" id="detail-photo-zoom" aria-label="View full screen" title="View full size">⤢ Full Screen</button>
          </div>
          <div class="detail-photo-caption" id="detail-photo-caption" style="${firstPhoto.caption ? '' : 'display:none;'}">${escapeHtml(firstPhoto.caption || '')}</div>
          ${hasMulti ? `
            <div class="detail-thumbs-strip" id="detail-thumbs-strip" role="listbox" aria-label="Unit photos">
              ${photos.map((p, idx) => `
                <button
                  type="button"
                  class="detail-thumb-btn ${idx === 0 ? 'active' : ''}"
                  data-detail-thumb="${idx}"
                  aria-label="Photo ${idx + 1}${p.caption ? `: ${escapeHtml(p.caption)}` : ''}"
                  aria-selected="${idx === 0 ? 'true' : 'false'}"
                >
                  <img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.caption || `${unit.title} photo ${idx + 1}`)}" loading="lazy" data-fallback-equipment="1" />
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div>
          <div class="detail-price-headline">
            Rental Rates
          </div>

          <div class="detail-rates-box">
            <div class="detail-rate-card">
              <span>Daily Rate</span>
              <strong>$${fmtMoney(unit.daily_rate)}</strong>
            </div>
            <div class="detail-rate-card">
              <span>Weekend Rate</span>
              <strong>$${fmtMoney(unit.weekend_rate)}</strong>
            </div>
            <div class="detail-rate-card">
              <span>Weekly Rate</span>
              <strong>$${fmtMoney(unit.weekly_rate)}</strong>
            </div>
            <div class="detail-rate-card">
              <span>Monthly Rate</span>
              <strong>$${fmtMoney(unit.monthly_rate)}</strong>
            </div>
          </div>

          <div class="detail-cta-stack">
            <button type="button" class="detail-stack-btn" data-open-lead="availability" data-unit-id="${unit.id}">
              <span>📅 CHECK AVAILABILITY</span> <span>&#9654;</span>
            </button>
            <button type="button" class="detail-stack-btn" data-open-lead="contact" data-unit-id="${unit.id}">
              <span>✉️ CONTACT US</span> <span>&#9654;</span>
            </button>
            <button type="button" class="detail-stack-btn" id="detail-print-btn">
              <span>🖨️ PRINT SPEC SHEET</span> <span>&#9654;</span>
            </button>
          </div>
        </div>
      </div>

      <div class="detail-tabs">
        <div class="detail-tab-btn active" style="cursor: default;">GENERAL INFO</div>
      </div>

      <div class="detail-tab-panel" id="detail-general-info">
        <div class="unit-general-info-content" style="white-space: pre-line; line-height: 1.75; font-size: 15px; color: #222; padding: 6px 4px;">${escapeHtml(unit.general_info || 'No Description is Available for this Unit')}</div>
        ${extraSpecs.length > 0 ? `
          <div class="detail-specs-grid">
            ${extraSpecs.map(([k, v]) => `
              <div class="detail-spec-item">
                <span>${escapeHtml(k)}</span>
                <strong>${escapeHtml(String(v))}</strong>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function bindDetailEvents(idOrOid) {
  const backBtn = document.getElementById('detail-back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      navigateTo('/inventory');
    });
  }
  const printBtn = document.getElementById('detail-print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  const unit = state.equipment.find(
    (u) => String(u.id) === String(idOrOid) || String(u.legacy_oid) === String(idOrOid)
  ) || state.equipment[0];

  if (unit) {
    const photos = getUnitGalleryPhotos(unit);
    let activeIdx = 0;
    const mainImg = document.getElementById('detail-main-photo');
    const counterEl = document.getElementById('detail-photo-counter');
    const captionEl = document.getElementById('detail-photo-caption');

    const setActivePhoto = (nextIdx) => {
      if (!photos.length) return;
      activeIdx = ((nextIdx % photos.length) + photos.length) % photos.length;
      const p = photos[activeIdx];
      if (mainImg) {
        mainImg.src = p.url;
        mainImg.alt = p.caption || unit.title;
      }
      if (counterEl) counterEl.textContent = `${activeIdx + 1} / ${photos.length}`;
      if (captionEl) {
        if (p.caption) {
          captionEl.textContent = p.caption;
          captionEl.style.display = '';
        } else {
          captionEl.textContent = '';
          captionEl.style.display = 'none';
        }
      }
      document.querySelectorAll('[data-detail-thumb]').forEach((btn) => {
        const isAct = Number(btn.getAttribute('data-detail-thumb')) === activeIdx;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
    };

    const prevBtn = document.getElementById('detail-photo-prev');
    const nextBtn = document.getElementById('detail-photo-next');
    const zoomBtn = document.getElementById('detail-photo-zoom');
    if (prevBtn) prevBtn.addEventListener('click', () => setActivePhoto(activeIdx - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => setActivePhoto(activeIdx + 1));
    if (zoomBtn) zoomBtn.addEventListener('click', () => openPhotoLightbox(photos, activeIdx, unit.title));
    if (mainImg) mainImg.addEventListener('click', () => openPhotoLightbox(photos, activeIdx, unit.title));
    document.querySelectorAll('[data-detail-thumb]').forEach((btn) => {
      btn.addEventListener('click', () => setActivePhoto(Number(btn.getAttribute('data-detail-thumb')) || 0));
    });
  }

  bindLeadButtons();
}

// 4. WHY RENT / RENTAL DEPARTMENT VIEW (Verbatim match to step_63_media_0.png)
function renderWhyRentView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1">Maine Equipment Rentals Rental Department</h1>
      <div style="display: grid; grid-template-columns: 1fr 280px; gap: 28px; align-items: start;">
        <div>
          <h2 class="interior-h2" style="margin-top: 0;">The Benefits of Renting Equipment</h2>
          <ul class="benefits-list">
            <li><strong>Get up-to-date technology.</strong> The rental market is competitive and we offer recent-generation machines that get jobs done faster and more efficiently. Up-to-date equipment means less breakdowns and less chance of expensive employees standing around on the job site.</li>
            <li><strong>Avoid maintenance costs.</strong> If you buy the equipment you have to worry about regular maintenance throughout the entire year.</li>
            <li><strong>Save on transport efforts.</strong> You are not a transport company. You are a construction company. Focus on getting the job done and making money. Let us worry about delivering you equipment when and where you need it.</li>
            <li><strong>Pursue new opportunities.</strong> Some projects require specialized equipment if they are to be done correctly and efficiently. Buying the equipment may not be economically viable. On the other hand, rental can let you expand your project horizons while staying profitable.</li>
            <li><strong>Cut opportunity costs.</strong> If you buy instead of renting, you tie up capital that is then no longer available for other projects. That can cost you opportunities you would have liked to pursue. You can keep your options open by renting instead of buying.</li>
            <li><strong>Make direct tax deductions.</strong> Rental costs are often immediately deductible as business expenses. Purchases of construction equipment on the other hand often need to be depreciated over the lifetime of the equipment.</li>
            <li><strong>Improve your balance sheet.</strong> This is another one to make bean-counters happy! Your finance department will appreciate the fact that rental expenses are not considered to be a balance sheet liability. Among other things, you preserve more of your company's borrowing power.</li>
          </ul>
        </div>
        <div>
          <img src="/images/equipment/excavator-xcmg-xe80u.svg" alt="Excavator at work" style="width: 100%; border: 1px solid #ddd;" />
        </div>
      </div>

      <div style="display: flex; justify-content: space-around; gap: 24px; flex-wrap: wrap; margin-top: 28px;">
        <a href="/inventory" data-nav="/inventory" class="ds-submit-btn" style="text-align: center;">RENTAL INVENTORY</a>
        <a href="/fckimages/pdf/New-Upgraded-Price-list-7-27-2026.pdf" target="_blank" rel="noopener" class="ds-submit-btn" style="text-align: center;">PRICE LIST (PDF)</a>
        <a href="/reserve" data-nav="/reserve" class="ds-submit-btn" style="text-align: center;">MAKE A RENT</a>
      </div>
    </div>
  `;
}

// 5. ABOUT US VIEW (Verbatim match to step_61_media_0.png)
function renderAboutView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1">About Maine Equipment Rentals</h1>
      <p class="interior-p">
        At Maine Equipment Rentals, we make it easy to get the job done—big or small. Whether you’re a contractor taking on a major commercial build or a homeowner with a weekend DIY project, we’re here with the right equipment, exactly when and where you need it. With convenient locations in Manchester and Hermon, ME, and delivery available within a 75-to 100-mile radius, including Augusta, Bangor, and even across state lines into New Hampshire, we help keep your job site moving.
      </p>
      <p class="interior-p">
        Family-owned and employee-owned, Maine Equipment Rentals has proudly served our community for over six years. Our commitment to excellent customer service has earned us the highest-rated reviews on Google and Facebook among rental companies in the U.S. But beyond the ratings, we’re grounded in local values and proud supporters of initiatives like Neighbors Helping Neighbors, demonstrating our belief in building stronger communities together!
      </p>

      <h2 class="interior-h2">Rental Equipment for Every Job</h2>
      <p class="interior-p">
        Our extensive and always-growing fleet includes everything, ranging from heavy equipment and compact machines to essential tools and attachments. Whether you need an excavator, skid steer, backhoe, aerial lift, trencher, auger, or compactor, you’ll find the right piece of equipment, clean, reliable, and low-hour, ready to work as hard as you do. We also offer a wide range of power tools and attachments to match your specific needs. And because most of our equipment is available for sale, too, you’re never limited to just renting.
      </p>

      <h2 class="interior-h2">Industry-Leading Brands</h2>
      <p class="interior-p">
        At Maine Equipment Rentals, we partner with some of the best names in the business to ensure you’re getting dependable, high-performance machines. We’re proud to carry equipment from TYM® Tractors, and we’re partnered with one of the largest TYM dealers in the country. We also stock premium models from XCMG Equipment and Wacker Neuson, known for innovation, durability, and ease of use. No matter what your job’s demands are, our lineup has the muscle and versatility to get it done.
      </p>

      <h2 class="interior-h2">Contact Us</h2>
      <p class="interior-p">
        We’re here to help you make the most of your project. To learn more about our products, dial <a href="tel:2076212160"><strong>(207) 621-2160</strong></a> if you are in Manchester, or <a href="tel:2076050320"><strong>(207) 605-0320</strong></a> if you are in Hermon, ME. One of our friendly team members will help you schedule an appointment. Alternatively, you can explore our rental inventory online and complete the form below to let us know how we can help you. With flexible terms, expert guidance, and unbeatable service, Maine Equipment Rentals is your trusted partner for equipment solutions across Central and Northern Maine. Let’s get to work!
      </p>

      <hr style="border: none; border-top: 1px solid #ddd; margin: 36px 0;" />
      ${renderStandardContactFormHtml('about-contact-form')}
    </div>
  `;
}

// 6. CONTACT US VIEW (Matches step_51_media_0.png)
function renderStandardContactFormHtml(formId) {
  return `
    <div class="ds-form-wrap">
      <div class="ds-required-note">Asterisk indicates Required Field</div>
      <form id="${formId}">
        <div class="ds-form-group">
          <input type="text" name="first_name" class="ds-input" placeholder="First Name" required />
          <span class="ds-required-star">*</span>
        </div>
        <div class="ds-form-group">
          <input type="text" name="last_name" class="ds-input" placeholder="Last Name" required />
          <span class="ds-required-star">*</span>
        </div>
        <div class="ds-form-group">
          <input type="email" name="email" class="ds-input" placeholder="Email" required />
          <span class="ds-required-star">*</span>
        </div>
        <div class="ds-form-group">
          <input type="tel" name="phone" class="ds-input" placeholder="Phone" required />
          <span class="ds-required-star">*</span>
        </div>
        <div class="ds-form-group">
          <select name="location_preference" class="ds-select" aria-label="Select A Location">
            <option value="Manchester">Select A Location — Manchester, ME</option>
            <option value="Hermon">Hermon, ME</option>
            <option value="Either">Either Location</option>
          </select>
        </div>
        <div class="ds-form-group">
          <textarea name="comments" rows="4" class="ds-textarea" placeholder="Comments/Questions"></textarea>
        </div>
        <label class="ds-checkbox-row">
          <span>Subscribe to Newsletter:</span>
          <input type="checkbox" name="newsletter_opt_in" value="1" checked />
        </label>
        <div class="ds-submit-wrap">
          <button type="submit" class="ds-submit-btn">SUBMIT</button>
        </div>
        <div class="form-status-msg" style="margin-top: 16px; text-align: center;"></div>
      </form>
    </div>
  `;
}

function renderContactView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1"><span>✉️</span> Contact Us</h1>
      ${renderStandardContactFormHtml('contact-page-form')}
    </div>
  `;
}

// 7. RENTAL RESERVATION INQUIRY VIEW (Matches step_65_media_0.png)
function renderReserveView() {
  const equipmentOptions = state.equipment
    .map((u) => `<option value="${escapeHtml(u.title)}">${escapeHtml(u.title)} ($${fmtMoney(u.daily_rate)}/day | $${fmtMoney(u.weekly_rate)}/wk)</option>`)
    .join('');

  return `
    <div class="interior-page">
      <h1 class="interior-h1">📅 Rental Reservation Inquiry</h1>
      <div class="ds-form-wrap">
        <div class="ds-required-note">Asterisk indicates Required Field</div>
        <form id="reserve-form">
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <input type="text" name="first_name" class="ds-input" placeholder="First Name" required />
              <span class="ds-required-star">*</span>
            </div>
            <div class="ds-form-group">
              <input type="text" name="last_name" class="ds-input" placeholder="Last Name" required />
              <span class="ds-required-star">*</span>
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <input type="email" name="email" class="ds-input" placeholder="Email" required />
              <span class="ds-required-star">*</span>
            </div>
            <div class="ds-form-group">
              <input type="tel" name="phone" class="ds-input" placeholder="Phone" required />
              <span class="ds-required-star">*</span>
            </div>
          </div>
          <div class="ds-form-group">
            <input type="text" name="address" class="ds-input" placeholder="Street Address / Jobsite Address" />
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <input type="text" name="city" class="ds-input" placeholder="City" />
            </div>
            <div class="ds-form-row-2">
              <div class="ds-form-group">
                <input type="text" name="state" class="ds-input" placeholder="State" value="ME" />
              </div>
              <div class="ds-form-group">
                <input type="text" name="zip" class="ds-input" placeholder="Zip Code" />
              </div>
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <select name="location_preference" class="ds-select">
                <option value="Manchester">Select A Location: Manchester, ME</option>
                <option value="Hermon">Select A Location: Hermon, ME</option>
              </select>
            </div>
            <div class="ds-form-group">
              <select name="equipment_title" class="ds-select">
                <option value="">(Optional) Select Equipment Unit...</option>
                ${equipmentOptions}
              </select>
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <label style="font-size:13px;font-weight:700;display:block;margin-bottom:4px;">Estimated Start Date</label>
              <input type="date" name="start_date" class="ds-input" />
            </div>
            <div class="ds-form-group">
              <label style="font-size:13px;font-weight:700;display:block;margin-bottom:4px;">Estimated End Date</label>
              <input type="date" name="end_date" class="ds-input" />
            </div>
          </div>
          <div class="ds-form-group">
            <select name="delivery_option" class="ds-select">
              <option value="Deliver to Jobsite">Delivery Needed: Deliver to Jobsite (75-100 Mile Radius)</option>
              <option value="Customer Pickup">I Will Pick Up at Branch</option>
            </select>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <input type="text" name="birthday" class="ds-input" placeholder="Birthday (MM/DD/YYYY)" />
            </div>
            <div class="ds-form-group">
              <input type="text" name="license_number" class="ds-input" placeholder="Driver's License #" />
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <input type="text" name="license_expiration" class="ds-input" placeholder="License Expiration Date" />
            </div>
            <div class="ds-form-group">
              <input type="text" name="license_state" class="ds-input" placeholder="License State" />
            </div>
          </div>
          <div class="ds-form-group">
            <textarea name="comments" rows="4" class="ds-textarea" placeholder="Comments/Questions, Attachments Needed, or Special Delivery Instructions"></textarea>
          </div>
          <label class="ds-checkbox-row">
            <span>Subscribe to Newsletter:</span>
            <input type="checkbox" name="newsletter_opt_in" value="1" checked />
          </label>
          <div class="ds-submit-wrap">
            <button type="submit" class="ds-submit-btn">SUBMIT RESERVATION INQUIRY</button>
          </div>
          <div class="form-status-msg" style="margin-top: 16px; text-align: center;"></div>
        </form>
      </div>
    </div>
  `;
}

// 8. LOCATIONS OVERVIEW & BRANCH PAGES
const MER_LOCATIONS = {
  manchester: {
    key: 'manchester',
    city: 'Manchester',
    regionLabel: 'Central Maine Headquarters',
    street: '22 Range Way',
    cityStateZip: 'Manchester, ME 04351',
    fullAddress: '22 Range Way, Manchester, ME 04351',
    settingPhoneKey: 'manchester_phone',
    defaultPhone: '207.621.2160',
    coordsDisplay: '44.3238° N, 69.8455° W',
    mapEmbed: 'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1sMaine+Equipment+Rentals,+22+Range+Way,+Manchester,+ME+04351!6i15',
    satelliteEmbed: 'https://www.google.com/maps/embed?origin=mfe&pb=!1m4!2m1!1sMaine+Equipment+Rentals,+22+Range+Way,+Manchester,+ME+04351!5e1!6i16',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Maine+Equipment+Rentals,+22+Range+Way,+Manchester,+ME+04351',
    googleDirectionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Maine+Equipment+Rentals,+22+Range+Way,+Manchester,+ME+04351',
    appleMapsUrl: 'https://maps.apple.com/?daddr=22+Range+Way,+Manchester,+ME+04351&q=Maine+Equipment+Rentals',
    highwayAccess: 'Just off US Route 202 / Western Ave — 5 minutes west of I-95 Exit 109 (Augusta).',
    directionsLong: 'Conveniently located at 22 Range Way just off US Route 202 / Western Ave, minutes west of Augusta and Interstate 95 (Exit 109). Easy commercial yard access for trailers with staff on-site to assist with loading and tie-downs.',
    serviceAreas: ['Augusta', 'Waterville', 'Lewiston / Auburn', 'Midcoast', 'Greater Portland', 'Central ME & NH']
  },
  hermon: {
    key: 'hermon',
    city: 'Hermon',
    regionLabel: 'Greater Bangor & Northern Maine',
    street: '21 Freedom Pkwy',
    cityStateZip: 'Hermon, ME 04401',
    fullAddress: '21 Freedom Pkwy, Hermon, ME 04401',
    settingPhoneKey: 'hermon_phone',
    defaultPhone: '207.605.0320',
    coordsDisplay: '44.7950° N, 68.8457° W',
    mapEmbed: 'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1sMaine+Equipment+Rentals,+21+Freedom+Pkwy,+Hermon,+ME+04401!6i15',
    satelliteEmbed: 'https://www.google.com/maps/embed?origin=mfe&pb=!1m4!2m1!1sMaine+Equipment+Rentals,+21+Freedom+Pkwy,+Hermon,+ME+04401!5e1!6i16',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Maine+Equipment+Rentals,+21+Freedom+Pkwy,+Hermon,+ME+04401',
    googleDirectionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Maine+Equipment+Rentals,+21+Freedom+Pkwy,+Hermon,+ME+04401',
    appleMapsUrl: 'https://maps.apple.com/?daddr=21+Freedom+Pkwy,+Hermon,+ME+04401&q=Maine+Equipment+Rentals',
    highwayAccess: 'Inside Freedom Industrial Park off US Route 2 / Coldbrook Rd — minutes from I-95 Exit 180.',
    directionsLong: 'Located directly in Freedom Industrial Park off US Route 2 (Coldbrook Road / I-95 Exit 180), providing rapid yard pickup and jobsite delivery across Bangor, Brewer, Orono, Ellsworth, Downeast, and Northern Maine.',
    serviceAreas: ['Bangor', 'Brewer', 'Orono / Old Town', 'Ellsworth / MDI', 'Downeast', 'Northern Maine']
  }
};

const MER_STORE_HOURS = [
  { day: 'Monday', hours: '7:00 AM – 5:00 PM' },
  { day: 'Tuesday', hours: '7:00 AM – 5:00 PM' },
  { day: 'Wednesday', hours: '7:00 AM – 5:00 PM' },
  { day: 'Thursday', hours: '7:00 AM – 5:00 PM' },
  { day: 'Friday', hours: '7:00 AM – 5:00 PM' },
  { day: 'Saturday', hours: '7:00 AM – 11:00 AM' },
  { day: 'Sunday', hours: 'Closed' }
];

function getBranchOpenStatus() {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      weekday: 'long',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false
    }).formatToParts(new Date());
    const map = {};
    parts.forEach((p) => { map[p.type] = p.value; });
    const day = map.weekday || 'Monday';
    const hour = Number(map.hour || 0) % 24;
    const minute = Number(map.minute || 0);
    const mins = hour * 60 + minute;

    if (day === 'Sunday') {
      return { isOpen: false, label: 'Closed · Opens Mon 7:00 AM', today: day, bucket: 'sun' };
    }
    if (day === 'Saturday') {
      if (mins >= 420 && mins < 660) {
        return { isOpen: true, label: 'Open Now · Closes 11:00 AM', today: day, bucket: 'sat' };
      }
      if (mins < 420) {
        return { isOpen: false, label: 'Closed · Opens Today 7:00 AM', today: day, bucket: 'sat' };
      }
      return { isOpen: false, label: 'Closed · Opens Mon 7:00 AM', today: day, bucket: 'sat' };
    }
    if (mins >= 420 && mins < 1020) {
      return { isOpen: true, label: 'Open Now · Closes 5:00 PM', today: day, bucket: 'weekday' };
    }
    if (mins < 420) {
      return { isOpen: false, label: 'Closed · Opens Today 7:00 AM', today: day, bucket: 'weekday' };
    }
    const nextOpen = day === 'Friday' ? 'Sat 7:00 AM' : 'Tomorrow 7:00 AM';
    return { isOpen: false, label: `Closed · Opens ${nextOpen}`, today: day, bucket: 'weekday' };
  } catch {
    return { isOpen: false, label: 'Mon–Fri 7–5 · Sat 7–11', today: '', bucket: '' };
  }
}

function getBranchPhoneInfo(loc) {
  const display = (state.settings && state.settings[loc.settingPhoneKey]) || loc.defaultPhone;
  const digits = String(display).replace(/\D/g, '') || loc.defaultPhone.replace(/\D/g, '');
  return { display, tel: digits };
}

function getBranchEquipmentCount(city) {
  const lower = city.toLowerCase();
  return state.equipment.filter((item) => (item.location || '').toLowerCase().includes(lower)).length;
}

function renderLocationsOverview() {
  const status = getBranchOpenStatus();
  const manchester = MER_LOCATIONS.manchester;
  const hermon = MER_LOCATIONS.hermon;
  const mPhone = getBranchPhoneInfo(manchester);
  const hPhone = getBranchPhoneInfo(hermon);

  const renderCard = (loc) => {
    const phone = getBranchPhoneInfo(loc);
    const unitCount = getBranchEquipmentCount(loc.city);
    return `
      <article class="loc-branch-card" id="loc-card-${loc.key}">
        <div class="loc-branch-head">
          <div>
            <h2 class="loc-branch-title">${loc.city}, ME</h2>
            <div class="loc-branch-region">${loc.regionLabel}</div>
          </div>
          <span class="loc-status-badge ${status.isOpen ? 'loc-status-badge--open' : 'loc-status-badge--closed'}">
            <span class="loc-status-dot" aria-hidden="true"></span>
            ${escapeHtml(status.label)}
          </span>
        </div>

        <div class="loc-map-toolbar">
          <div class="loc-map-toggle" role="group" aria-label="${loc.city} map view mode">
            <button type="button" class="loc-map-toggle-btn active" data-map-target="loc-map-${loc.key}" data-map-src="${loc.mapEmbed}">Map</button>
            <button type="button" class="loc-map-toggle-btn" data-map-target="loc-map-${loc.key}" data-map-src="${loc.satelliteEmbed}">Satellite</button>
          </div>
          <div class="loc-map-meta">
            <span>${loc.coordsDisplay}</span>
            <a href="${loc.googleMapsUrl}" target="_blank" rel="noopener noreferrer" class="loc-map-external">Open in Google Maps ↗</a>
          </div>
        </div>

        <div class="loc-map-frame-wrap">
          <iframe
            id="loc-map-${loc.key}"
            class="loc-map-frame"
            title="Maine Equipment Rentals ${loc.city} Location Map"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
            src="${loc.mapEmbed}"
          ></iframe>
        </div>

        <div class="loc-branch-body">
          <div class="loc-info-row">
            <div>
              <div class="loc-address-line">${loc.street}, ${loc.cityStateZip}</div>
              <a href="tel:${phone.tel}" class="loc-phone-link">☎ ${escapeHtml(phone.display)}</a>
            </div>
            <button type="button" class="loc-copy-btn" data-copy-address="${escapeHtml(loc.fullAddress)}">
              Copy Address
            </button>
          </div>

          <p class="loc-access-note">${loc.highwayAccess}</p>

          <div class="loc-hours-compact">
            <div class="loc-hours-pill ${status.bucket === 'weekday' ? 'loc-hours-pill--today' : ''}">
              <div class="loc-hours-days">Mon – Fri</div>
              <div class="loc-hours-time">7:00 AM – 5:00 PM</div>
            </div>
            <div class="loc-hours-pill ${status.bucket === 'sat' ? 'loc-hours-pill--today' : ''}">
              <div class="loc-hours-days">Saturday</div>
              <div class="loc-hours-time">7:00 AM – 11:00 AM</div>
            </div>
            <div class="loc-hours-pill ${status.bucket === 'sun' ? 'loc-hours-pill--today' : ''}">
              <div class="loc-hours-days">Sunday</div>
              <div class="loc-hours-time">Closed</div>
            </div>
          </div>

          <div>
            <div class="loc-areas-label">Primary Service &amp; Delivery Area</div>
            <div class="loc-areas-list">
              ${loc.serviceAreas.map((area) => `<span class="loc-area-chip">${escapeHtml(area)}</span>`).join('')}
            </div>
          </div>

          <div class="loc-actions">
            <a href="${loc.googleDirectionsUrl}" target="_blank" rel="noopener noreferrer" class="btn-red">
              Get Directions
            </a>
            <a href="${loc.appleMapsUrl}" target="_blank" rel="noopener noreferrer" class="loc-btn-outline">
              Apple Maps
            </a>
            <a href="/inventory" data-nav="/inventory" class="btn-filter-dark">
              Browse Rental Fleet
            </a>
            <a href="/locations/${loc.key}" data-nav="/locations/${loc.key}" class="loc-btn-outline">
              Full Hours &amp; Info
            </a>
          </div>
        </div>
      </article>
    `;
  };

  return `
    <div class="loc-page">
      <section class="loc-hero">
        <div class="loc-hero-inner">
          <div>
            <div class="loc-hero-eyebrow">Manchester &amp; Hermon, Maine</div>
            <h1 class="loc-hero-title">Locations, Directions &amp; Store Hours</h1>
            <p class="loc-hero-sub">
              Two full-service heavy equipment rental yards right off I-95, with fast jobsite delivery across Maine and New Hampshire.
            </p>
          </div>
          <div class="loc-hero-actions">
            <a href="tel:${mPhone.tel}" class="loc-hero-btn">Manchester: ${escapeHtml(mPhone.display)}</a>
            <a href="tel:${hPhone.tel}" class="loc-hero-btn">Hermon: ${escapeHtml(hPhone.display)}</a>
            <a href="/reserve" data-nav="/reserve" class="loc-hero-btn loc-hero-btn--primary">Reserve / Delivery Quote</a>
          </div>
        </div>
      </section>

      <div class="loc-grid">
        ${renderCard(manchester)}
        ${renderCard(hermon)}
      </div>

      <section class="loc-coverage-strip">
        <div class="loc-coverage-item">
          <h3>75–100 Mile Statewide Delivery</h3>
          <p>
            Need equipment dropped directly at your jobsite? Our dedicated delivery fleet hauls excavators, skid steers, lifts, and attachments from both Manchester and Hermon across Central Maine, Greater Bangor, Midcoast, Downeast, and into New Hampshire.
          </p>
        </div>
        <div class="loc-coverage-item">
          <h3>Fast Yard Pickup &amp; Loading</h3>
          <p>
            Both yards feature wide commercial access off Route 202 and I-95 Exit 180. Pull right in and our crew will walk you through machine controls and help load and secure your rental.
          </p>
        </div>
        <div class="loc-coverage-cta">
          <a href="/reserve" data-nav="/reserve" class="btn-red" style="text-align:center;">Request Delivery Quote</a>
          <a href="/contact" data-nav="/contact" class="btn-filter-dark" style="text-align:center;">Contact Our Team</a>
        </div>
      </section>
    </div>
  `;
}

function renderBranchLocationView(branch) {
  const loc = branch === 'hermon' ? MER_LOCATIONS.hermon : MER_LOCATIONS.manchester;
  const otherLoc = branch === 'hermon' ? MER_LOCATIONS.manchester : MER_LOCATIONS.hermon;
  const phone = getBranchPhoneInfo(loc);
  const status = getBranchOpenStatus();
  const unitCount = getBranchEquipmentCount(loc.city);

  document.title = `Hours & Location | Maine Equipment Rentals | ${loc.city}, ME`;

  return `
    <div class="loc-page" style="padding-top:28px;">
      <div class="loc-breadcrumb">
        <div>
          <a href="/locations" data-nav="/locations">← All Locations</a>
          <span style="margin:0 8px;color:#999;">/</span>
          <strong>${loc.city}, ME</strong>
        </div>
        <a href="/locations/${otherLoc.key}" data-nav="/locations/${otherLoc.key}">
          Switch to ${otherLoc.city} Branch →
        </a>
      </div>

      <div class="loc-grid">
        <div class="loc-branch-card">
          <div class="loc-branch-head">
            <div>
              <h1 class="loc-branch-title" style="font-size:28px;">Maine Equipment Rentals — ${loc.city}</h1>
              <div class="loc-branch-region">${loc.regionLabel}</div>
            </div>
            <span class="loc-status-badge ${status.isOpen ? 'loc-status-badge--open' : 'loc-status-badge--closed'}">
              <span class="loc-status-dot" aria-hidden="true"></span>
              ${escapeHtml(status.label)}
            </span>
          </div>

          <div class="loc-branch-body">
            <div class="loc-info-row">
              <div>
                <div class="loc-address-line">${loc.street}, ${loc.cityStateZip}</div>
                <a href="tel:${phone.tel}" class="loc-phone-link">☎ ${escapeHtml(phone.display)}</a>
              </div>
              <button type="button" class="loc-copy-btn" data-copy-address="${escapeHtml(loc.fullAddress)}">
                Copy Address
              </button>
            </div>

            <p class="loc-access-note">${loc.directionsLong}</p>

            <div>
              <h2 style="font-family:'Oswald',var(--font-heading);font-size:20px;margin:0 0 10px;color:#111;">Store Hours (Eastern Time)</h2>
              <table class="detail-spec-table">
                <tbody>
                  ${MER_STORE_HOURS.map((row) => `
                    <tr class="${status.today === row.day ? 'loc-today-row' : ''}">
                      <th>${row.day}${status.today === row.day ? ' (Today)' : ''}</th>
                      <td>${row.hours}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <div>
              <div class="loc-areas-label">Areas Served From ${loc.city}</div>
              <div class="loc-areas-list">
                ${loc.serviceAreas.map((area) => `<span class="loc-area-chip">${escapeHtml(area)}</span>`).join('')}
              </div>
            </div>

            <div class="loc-actions">
              <a href="${loc.googleDirectionsUrl}" target="_blank" rel="noopener noreferrer" class="btn-red">
                Get Google Directions
              </a>
              <a href="${loc.appleMapsUrl}" target="_blank" rel="noopener noreferrer" class="loc-btn-outline">
                Apple Maps
              </a>
              <a href="/inventory" data-nav="/inventory" class="btn-filter-dark">
                Browse Rental Inventory
              </a>
              <a href="/reserve" data-nav="/reserve" class="loc-btn-outline">
                Reserve / Delivery Quote
              </a>
            </div>
          </div>
        </div>

        <div class="loc-branch-card">
          <div class="loc-branch-head">
            <div>
              <h2 class="loc-branch-title">Yard Map &amp; Satellite View</h2>
              <div class="loc-branch-region">${loc.fullAddress}</div>
            </div>
            <a href="${loc.googleMapsUrl}" target="_blank" rel="noopener noreferrer" class="loc-hero-btn" style="padding:7px 12px;font-size:12.5px;">
              Open Full Map ↗
            </a>
          </div>

          <div class="loc-map-toolbar">
            <div class="loc-map-toggle" role="group" aria-label="${loc.city} map view mode">
              <button type="button" class="loc-map-toggle-btn active" data-map-target="loc-map-branch-${loc.key}" data-map-src="${loc.mapEmbed}">Map</button>
              <button type="button" class="loc-map-toggle-btn" data-map-target="loc-map-branch-${loc.key}" data-map-src="${loc.satelliteEmbed}">Satellite</button>
            </div>
            <div class="loc-map-meta">
              <span>GPS: ${loc.coordsDisplay}</span>
            </div>
          </div>

          <div class="loc-map-frame-wrap loc-map-frame-wrap--tall" style="flex:1;">
            <iframe
              id="loc-map-branch-${loc.key}"
              class="loc-map-frame"
              title="Map of Maine Equipment Rentals ${loc.city} Branch"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              allowfullscreen
              src="${loc.mapEmbed}"
            ></iframe>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindLocationsEvents() {
  document.querySelectorAll('[data-map-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-map-target');
      const nextSrc = btn.getAttribute('data-map-src');
      const iframe = document.getElementById(targetId);
      if (iframe && nextSrc && iframe.getAttribute('src') !== nextSrc) {
        iframe.setAttribute('src', nextSrc);
      }
      const group = btn.parentElement;
      if (group) {
        group.querySelectorAll('.loc-map-toggle-btn').forEach((b) => b.classList.remove('active'));
      }
      btn.classList.add('active');
    });
  });

  document.querySelectorAll('[data-copy-address]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const addr = btn.getAttribute('data-copy-address') || '';
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(addr);
        btn.textContent = '✓ Copied';
      } catch {
        btn.textContent = addr;
      }
      setTimeout(() => {
        btn.textContent = orig;
      }, 2000);
    });
  });
}

// 9. CAREERS VIEW (Matches step_59_media_0.png)
function renderCareersView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1">Careers</h1>
      <p class="interior-p">
        Join our employee-owned and family-owned team at Maine Equipment Rentals in Manchester or Hermon, ME! Complete the employment inquiry below and optionally attach your resume.
      </p>
      <div class="ds-form-wrap">
        <div class="ds-required-note">Asterisk indicates Required Field</div>
        <form id="careers-form">
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <input type="text" name="first_name" class="ds-input" placeholder="First Name" required />
              <span class="ds-required-star">*</span>
            </div>
            <div class="ds-form-group">
              <input type="text" name="last_name" class="ds-input" placeholder="Last Name" required />
              <span class="ds-required-star">*</span>
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <input type="email" name="email" class="ds-input" placeholder="Email" required />
              <span class="ds-required-star">*</span>
            </div>
            <div class="ds-form-group">
              <input type="tel" name="phone" class="ds-input" placeholder="Phone" required />
              <span class="ds-required-star">*</span>
            </div>
          </div>
          <div class="ds-form-group">
            <input type="text" name="address" class="ds-input" placeholder="Address" />
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <input type="text" name="city" class="ds-input" placeholder="City" />
            </div>
            <div class="ds-form-row-2">
              <div class="ds-form-group">
                <input type="text" name="state" class="ds-input" placeholder="State" value="ME" />
              </div>
              <div class="ds-form-group">
                <input type="text" name="zip" class="ds-input" placeholder="Zip Code" />
              </div>
            </div>
          </div>
          <div class="ds-form-group">
            <select name="location_preference" class="ds-select">
              <option value="Manchester">Select A Location — Manchester, ME</option>
              <option value="Hermon">Hermon, ME</option>
            </select>
          </div>

          <div style="margin: 18px 0; padding: 16px; background: #f5f5f5; border: 1px solid #ddd;">
            <strong style="display:block; margin-bottom: 10px;">Pick your area(s) of Interest:</strong>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px;">
              <label><input type="checkbox" name="interest" value="Sales" /> Sales / Rental Counter</label>
              <label><input type="checkbox" name="interest" value="Administration/Office" /> Administration/Office</label>
              <label><input type="checkbox" name="interest" value="Financing" /> Financing</label>
              <label><input type="checkbox" name="interest" value="Parts and Accessories" /> Parts and Accessories</label>
              <label><input type="checkbox" name="interest" value="Service / Heavy Equipment Tech" /> Service / Heavy Equipment Tech</label>
              <label><input type="checkbox" name="interest" value="CDL Delivery Driver" /> CDL Delivery Driver</label>
            </div>
          </div>

          <div class="ds-form-group">
            <label style="display:block; font-weight:700; margin-bottom:6px;">Upload Resume (PDF, DOC, DOCX — Optional):</label>
            <input type="file" id="career-resume-file" accept=".pdf,.doc,.docx,.txt" class="ds-input" />
          </div>

          <div class="ds-form-group">
            <textarea name="comments" rows="4" class="ds-textarea" placeholder="Comments/Questions &amp; Relevant Experience"></textarea>
          </div>
          <label class="ds-checkbox-row">
            <span>Subscribe to Newsletter:</span>
            <input type="checkbox" name="newsletter_opt_in" value="1" checked />
          </label>
          <div class="ds-submit-wrap">
            <button type="submit" class="ds-submit-btn">SUBMIT APPLICATION</button>
          </div>
          <div class="form-status-msg" style="margin-top: 16px; text-align: center;"></div>
        </form>
      </div>
    </div>
  `;
}

// 10. INTERACTIVE & PRINTABLE PRICE SHEET VIEW
function renderPriceSheetView() {
  const grouped = {};
  for (const item of state.equipment) {
    const c = item.category || 'Other Equipment';
    if (!grouped[c]) grouped[c] = [];
    grouped[c].push(item);
  }

  const sectionsHtml = Object.keys(grouped).sort().map((cat) => {
    const rows = grouped[cat].map((u) => `
      <tr>
        <td><a href="/inventory/${u.id}" data-nav="/inventory/${u.id}" style="font-weight:700;color:#0b3254;">${escapeHtml(u.title)}</a></td>
        <td>${escapeHtml(u.summary_specs || '')}</td>
        <td style="text-align:right;font-weight:700;">$${fmtMoney(u.daily_rate)}</td>
        <td style="text-align:right;">$${fmtMoney(u.weekend_rate)}</td>
        <td style="text-align:right;font-weight:700;">$${fmtMoney(u.weekly_rate)}</td>
        <td style="text-align:right;font-weight:700;">$${fmtMoney(u.monthly_rate)}</td>
        <td style="text-align:right;">
          <button type="button" class="btn-filter-dark" style="padding:5px 10px;font-size:12px;" data-open-lead="quote" data-unit-id="${u.id}">Quote</button>
        </td>
      </tr>
    `).join('');

    return `
      <div style="margin-bottom: 28px;">
        <h3 style="background:#0c0d0d;color:#fff;padding:10px 16px;margin:0;font-family:'Oswald',sans-serif;text-transform:uppercase;letter-spacing:0.8px;">
          ${escapeHtml(cat)}
        </h3>
        <div style="overflow-x:auto;">
          <table class="admin-table" style="border:1px solid #ddd;">
            <thead>
              <tr>
                <th>Equipment Model</th>
                <th>Key Specifications</th>
                <th style="text-align:right;">Daily</th>
                <th style="text-align:right;">Weekend</th>
                <th style="text-align:right;">Weekly</th>
                <th style="text-align:right;">Monthly (4-Wk)</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }).join('');

  setTimeout(() => bindLeadButtons(), 0);

  return `
    <div class="page-container">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;margin-bottom:24px;">
        <div>
          <h1 style="margin:0 0 6px;font-size:36px;">Maine Equipment Rentals — Official Price List</h1>
          <p style="margin:0;color:#555;">Official printable PDF Price List and live Daily, Weekend, Weekly, and Monthly rates across Manchester and Hermon.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="/fckimages/pdf/New-Upgraded-Price-list-7-27-2026.pdf" target="_blank" rel="noopener" class="btn-red">
            📄 Open Full-Screen PDF
          </a>
          <a href="/fckimages/pdf/New-Upgraded-Price-list-7-27-2026.pdf" download="Maine-Equipment-Rentals-Price-List.pdf" class="btn-filter-dark">
            📥 Download Official PDF Price List
          </a>
        </div>
      </div>

      <div style="margin-bottom: 32px; border: 2px solid #0c0d0d; border-radius: 4px; overflow: hidden; background: #1e293b;">
        <iframe
          src="/fckimages/pdf/New-Upgraded-Price-list-7-27-2026.pdf"
          title="Maine Equipment Rentals Official Price List PDF"
          width="100%"
          height="780"
          style="border: 0; display: block;"
        ></iframe>
      </div>

      ${sectionsHtml}
    </div>
  `;
}

// 11. LEGAL & SITEMAP VIEWS (Matches step_79)
function renderTermsView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1">TERMS OF USE</h1>
      <p class="interior-p">Welcome to our digital storefront.</p>
      <p class="interior-p"><strong>Introduction.</strong> These Terms of Use govern your access to and use of the Maine Equipment Rentals website and online quote/reservation services. By accessing or using this website, you agree to be bound by these Terms.</p>
      <p class="interior-p"><strong>Rental Rates &amp; Availability.</strong> All Daily, Weekend, Weekly, and Monthly rental rates displayed on this website are subject to machine availability, delivery distance, fuel/cleaning policies, and execution of a standard Maine Equipment Rentals rental agreement at our Manchester or Hermon branch.</p>
      <p class="interior-p"><strong>Ownership.</strong> All information, text, logos, equipment photography, and materials included on this site are the property of Maine Equipment Rentals and its equipment manufacturers.</p>
    </div>
  `;
}

function renderPrivacyPolicyView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1">PRIVACY POLICY</h1>
      <p class="interior-p">Maine Equipment Rentals respects your privacy. Contact information, quote inquiries, rental reservations, and employment applications submitted through our website are used exclusively by our Manchester and Hermon teams to fulfill your equipment rental requests and communicate with you regarding your order.</p>
      <p class="interior-p">We do not sell your personal contact information or phone numbers to third-party telemarketers. To request access to or deletion of your data, please visit our <a href="/privacy-request" data-nav="/privacy-request" style="text-decoration:underline;font-weight:700;">Privacy Request</a> page.</p>
    </div>
  `;
}

function renderPrivacyRequestView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1">PRIVACY REQUEST</h1>
      <p class="interior-p">Submit a request regarding your personal data stored with Maine Equipment Rentals.</p>
      ${renderStandardContactFormHtml('privacy-request-form')}
    </div>
  `;
}

function renderAccessibilityView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1">ACCESSIBILITY STATEMENT</h1>
      <p class="interior-p">Maine Equipment Rentals is committed to ensuring digital accessibility for people with disabilities. We continually improve the user experience for everyone and apply the relevant WCAG 2.1 AA accessibility standards across our catalog, forms, and navigation.</p>
      <p class="interior-p">If you need assistance browsing our equipment inventory or scheduling a rental, please call our Manchester team at <strong>(207) 621-2160</strong> or our Hermon team at <strong>(207) 605-0320</strong>.</p>
    </div>
  `;
}

function renderSitemapView() {
  return `
    <div class="interior-page">
      <h1 class="interior-h1">SITE MAP</h1>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px;">
        <div>
          <h3>Main Pages</h3>
          <ul class="benefits-list">
            <li><a href="/" data-nav="/">Home</a></li>
            <li><a href="/inventory" data-nav="/inventory">Rental Equipment Inventory</a></li>
            <li><a href="/price-sheet" data-nav="/price-sheet">Interactive Rental Price Sheet</a></li>
            <li><a href="/fckimages/pdf/New-Upgraded-Price-list-7-27-2026.pdf" target="_blank">Downloadable PDF Price Sheet</a></li>
            <li><a href="/why-rent" data-nav="/why-rent">Rental Department / Why Rent</a></li>
            <li><a href="/reserve" data-nav="/reserve">Rental Reservation Inquiry</a></li>
            <li><a href="/about" data-nav="/about">About Us</a></li>
            <li><a href="/contact" data-nav="/contact">Contact Us</a></li>
            <li><a href="/careers" data-nav="/careers">Careers</a></li>
            <li><a href="/locations" data-nav="/locations">Locations Overview</a></li>
            <li><a href="/locations/manchester" data-nav="/locations/manchester">Manchester, ME Branch</a></li>
            <li><a href="/locations/hermon" data-nav="/locations/hermon">Hermon, ME Branch</a></li>
          </ul>
        </div>
        <div>
          <h3>Equipment Categories</h3>
          <ul class="benefits-list">
            ${HOMEPAGE_CATEGORIES.map((c) => `<li><a href="/inventory?category=${encodeURIComponent(c.filter)}" data-nav="/inventory?category=${encodeURIComponent(c.filter)}">Browse ${escapeHtml(c.label)}</a></li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// LEAD MODAL (<dialog>) & FORM SUBMISSION LOGIC
// =========================================================
function bindLeadButtons() {
  document.querySelectorAll('[data-open-lead]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const leadType = btn.getAttribute('data-open-lead');
      const unitId = btn.getAttribute('data-unit-id');
      openLeadModal(leadType, unitId);
    });
  });
}

function openLeadModal(leadType, unitId) {
  const dialog = document.getElementById('lead-modal');
  const titleEl = document.getElementById('lead-modal-title');
  const bodyEl = document.getElementById('lead-modal-body');
  if (!dialog || !bodyEl) return;

  const unit = state.equipment.find((u) => String(u.id) === String(unitId));
  trackAnalyticsEvent('lead_open', {
    category: unit ? unit.category : '',
    equipment_id: unit ? unit.id : null,
    equipment_title: unit ? unit.title : '',
    label: leadType || 'availability'
  });
  const titles = {
    quote: 'Get A Quote',
    availability: 'Check Availability',
    contact: 'Contact Us About This Machine'
  };
  titleEl.textContent = titles[leadType] || 'Get A Quote';

  const unitBanner = unit
    ? `<div style="background:#f5f5f5;border-left:4px solid #b10000;padding:12px 14px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <strong style="font-size:17px;">${escapeHtml(unit.title)}</strong>
          <div style="font-size:13px;color:#555;">Stock #${escapeHtml(unit.stock_number || '—')} | Manchester &amp; Hermon, ME</div>
        </div>
        <div style="text-align:right;font-size:13px;font-weight:700;">
          Daily: $${fmtMoney(unit.daily_rate)}<br/>Weekly: $${fmtMoney(unit.weekly_rate)}
        </div>
      </div>`
    : '';

  bodyEl.innerHTML = `
    ${unitBanner}
    <div class="ds-required-note" style="margin-bottom:12px;">Asterisk indicates Required Field</div>
    <form id="modal-lead-form">
      <input type="hidden" name="lead_type" value="${escapeHtml(leadType)}" />
      <input type="hidden" name="equipment_id" value="${unit ? unit.id : ''}" />
      <input type="hidden" name="equipment_title" value="${unit ? escapeHtml(unit.title) : ''}" />

      <div class="ds-form-row-2">
        <div class="ds-form-group">
          <input type="text" name="first_name" class="ds-input" placeholder="First Name" required />
          <span class="ds-required-star">*</span>
        </div>
        <div class="ds-form-group">
          <input type="text" name="last_name" class="ds-input" placeholder="Last Name" required />
          <span class="ds-required-star">*</span>
        </div>
      </div>
      <div class="ds-form-row-2">
        <div class="ds-form-group">
          <input type="email" name="email" class="ds-input" placeholder="Email" required />
          <span class="ds-required-star">*</span>
        </div>
        <div class="ds-form-group">
          <input type="tel" name="phone" class="ds-input" placeholder="Phone" required />
          <span class="ds-required-star">*</span>
        </div>
      </div>
      <div class="ds-form-row-2">
        <div class="ds-form-group">
          <input type="text" name="city" class="ds-input" placeholder="Jobsite City / Town" />
        </div>
        <div class="ds-form-group">
          <select name="location_preference" class="ds-select">
            <option value="${unit && unit.location === 'Hermon' ? 'Hermon' : 'Manchester'}">Branch: Manchester, ME (207.621.2160)</option>
            <option value="Hermon" ${unit && unit.location === 'Hermon' ? 'selected' : ''}>Branch: Hermon, ME (207.605.0320)</option>
          </select>
        </div>
      </div>
      <div class="ds-form-row-2">
        <div class="ds-form-group">
          <label style="font-size:12px;font-weight:700;display:block;margin-bottom:3px;">Estimated Start Date</label>
          <input type="date" name="start_date" class="ds-input" />
        </div>
        <div class="ds-form-group">
          <label style="font-size:12px;font-weight:700;display:block;margin-bottom:3px;">Estimated End Date</label>
          <input type="date" name="end_date" class="ds-input" />
        </div>
      </div>
      <div class="ds-form-group">
        <select name="delivery_option" class="ds-select">
          <option value="Deliver to Jobsite">Deliver to Jobsite (Maine &amp; NH Delivery)</option>
          <option value="Customer Pickup">I Will Pick Up at Branch</option>
        </select>
      </div>
      <div class="ds-form-group">
        <textarea name="comments" rows="3" class="ds-textarea" placeholder="Comments/Questions"></textarea>
      </div>
      <label class="ds-checkbox-row">
        <span>Subscribe to Newsletter:</span>
        <input type="checkbox" name="newsletter_opt_in" value="1" checked />
      </label>
      <div class="ds-submit-wrap">
        <button type="submit" class="ds-submit-btn" style="width:100%;">SUBMIT REQUEST</button>
      </div>
      <div class="form-status-msg" style="margin-top: 12px; text-align: center;"></div>
    </form>
  `;

  dialog.showModal();
  bindStandardForm('modal-lead-form', leadType, () => {
    setTimeout(() => dialog.close(), 1800);
  });
}

function bindStandardForm(formId, defaultLeadType, onSuccess) {
  const form = document.getElementById(formId);
  if (!form) return;

  // Add invisible honeypot input to trap automated spam bots
  if (!form.querySelector('input[name="company_website"]')) {
    const hp = document.createElement('input');
    hp.type = 'text';
    hp.name = 'company_website';
    hp.tabIndex = -1;
    hp.autocomplete = 'off';
    hp.setAttribute('aria-hidden', 'true');
    hp.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
    form.appendChild(hp);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusEl = form.querySelector('.form-status-msg');
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) statusEl.innerHTML = '<span style="color:#555;">Submitting your request...</span>';

    const fd = new FormData(form);
    const payload = Object.fromEntries(fd.entries());
    payload.lead_type = payload.lead_type || defaultLeadType;
    payload.newsletter_opt_in = fd.get('newsletter_opt_in') ? 1 : 0;
    const attr = getAnalyticsAttribution();
    payload.referrer_source = attr.source;
    payload.referrer_domain = attr.domain;
    payload.utm_campaign = attr.utm_campaign;

    // Collect career interests checkboxes if present
    const interests = fd.getAll('interest');
    if (interests.length > 0) {
      payload.career_interests = interests.join(', ');
    }

    // Handle optional resume file upload with strict size & type checks
    const fileInput = form.querySelector('#career-resume-file');
    if (fileInput && fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      if (file.size > 1.5 * 1024 * 1024) {
        if (statusEl) {
          statusEl.innerHTML = '<div style="background:#fee2e2;color:#991b1b;padding:12px;border-radius:4px;font-weight:700;">Resume file is too large (max 1.5 MB).</div>';
        }
        if (submitBtn) submitBtn.disabled = false;
        return;
      }
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (!isSafeResumeData(dataUrl)) {
        if (statusEl) {
          statusEl.innerHTML = '<div style="background:#fee2e2;color:#991b1b;padding:12px;border-radius:4px;font-weight:700;">Unsupported file format. Please attach a PDF, DOC, DOCX, or TXT file.</div>';
        }
        if (submitBtn) submitBtn.disabled = false;
        return;
      }
      payload.resume_filename = file.name;
      payload.resume_data = dataUrl;
    }

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        trackAnalyticsEvent('lead_submit', {
          equipment_id: payload.equipment_id ? Number(payload.equipment_id) : null,
          equipment_title: payload.equipment_title || '',
          label: `${payload.lead_type || defaultLeadType} (${payload.location_preference || 'Manchester'})`
        });
        if (statusEl) {
          statusEl.innerHTML = `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:4px;font-weight:700;">
            ✓ Thank you! Your request${data.id ? ` (#${escapeHtml(data.id)})` : ''} has been received by our ${escapeHtml(payload.location_preference || 'Manchester')} team.
          </div>`;
        }
        form.reset();
        if (onSuccess) onSuccess();
      } else {
        throw new Error(data.error || 'Submission failed');
      }
    } catch (err) {
      if (statusEl) {
        statusEl.innerHTML = `<div style="background:#fee2e2;color:#991b1b;padding:12px;border-radius:4px;font-weight:700;">
          Error: ${escapeHtml(err.message)}. Please call 207.621.2160.
        </div>`;
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

// =========================================================
// ADMIN PORTAL (/admin)
// =========================================================
function waitForGoogleGsi(timeoutMs = 6000) {
  return new Promise((resolve) => {
    if (window.google && window.google.accounts && window.google.accounts.id) {
      resolve(window.google.accounts.id);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        clearInterval(timer);
        resolve(window.google.accounts.id);
      } else if (Date.now() - start >= timeoutMs) {
        clearInterval(timer);
        resolve(null);
      }
    }, 100);
  });
}

let adminToastTimer = null;
function showAdminToast(message, isError = false) {
  let toast = document.getElementById('admin-toast-el');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'admin-toast-el';
    toast.className = 'admin-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.toggle('admin-toast--error', Boolean(isError));
  toast.classList.add('show');
  if (adminToastTimer) clearTimeout(adminToastTimer);
  adminToastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

function normalizeUnitStatus(st) {
  if (!st) return 'Available';
  if (st === 'Out on Rent') return 'On Rent';
  return st;
}

function statusClassSuffix(st) {
  return normalizeUnitStatus(st).replace(/\s+/g, '');
}

function getFilteredAdminEquipment() {
  const q = (state.adminSearch || '').trim().toLowerCase();
  const cat = (state.adminCategory || '').trim().toLowerCase();
  const status = (state.adminStatus || '').trim().toLowerCase();

  let list = state.equipment.filter((u) => {
    if (q) {
      const hay = [u.title, u.make, u.model, u.category, u.stock_number, u.summary_specs]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (cat && (u.category || '').trim().toLowerCase() !== cat) return false;
    if (status && normalizeUnitStatus(u.status).toLowerCase() !== status) return false;
    return true;
  });

  if (state.adminSort === 'title-asc') {
    list = [...list].sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  } else if (state.adminSort === 'price-asc') {
    list = [...list].sort((a, b) => (a.daily_rate ?? 999999) - (b.daily_rate ?? 999999));
  } else if (state.adminSort === 'price-desc') {
    list = [...list].sort((a, b) => (b.daily_rate ?? 0) - (a.daily_rate ?? 0));
  } else if (state.adminSort === 'stock') {
    list = [...list].sort((a, b) => String(a.stock_number || '').localeCompare(String(b.stock_number || '')));
  } else if (state.adminSort === 'category') {
    list = [...list].sort((a, b) => (a.category || '').localeCompare(b.category || '') || (a.title || '').localeCompare(b.title || ''));
  }

  return list;
}

function getFilteredAdminLeads() {
  const q = (state.adminLeadSearch || '').trim().toLowerCase();
  const status = (state.adminLeadStatus || '').trim().toLowerCase();
  const type = (state.adminLeadType || '').trim().toLowerCase();
  const branch = (state.adminLeadBranch || '').trim().toLowerCase();

  return state.adminLeads.filter((l) => {
    if (q) {
      const hay = [
        l.first_name, l.last_name, l.email, l.phone,
        l.equipment_title, l.comments, l.location_preference, l.lead_type
      ].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (status && (l.status || '').toLowerCase() !== status) return false;
    if (type && (l.lead_type || '').toLowerCase() !== type) return false;
    if (branch && !(l.location_preference || '').toLowerCase().includes(branch)) return false;
    return true;
  });
}

function exportEquipmentCsv(items) {
  const headers = [
    'id', 'stock_number', 'title', 'make', 'model', 'year', 'category',
    'status', 'daily_rate', 'weekend_rate', 'weekly_rate',
    'monthly_rate', 'fuel_type', 'engine', 'horsepower', 'weight',
    'lift_capacity', 'summary_specs', 'photo_count'
  ];
  const csvRows = [headers.join(',')];
  for (const u of items) {
    csvRows.push(headers.map((h) => `"${String(u[h] ?? '').replace(/"/g, '""')}"`).join(','));
  }
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = 'maine-equipment-rentals-inventory.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

function exportLeadsCsv(leads) {
  const headers = [
    'id', 'created_at', 'lead_type', 'status', 'first_name', 'last_name',
    'email', 'phone', 'location_preference', 'equipment_title',
    'start_date', 'end_date', 'delivery_option', 'comments'
  ];
  const csvRows = [headers.join(',')];
  for (const l of leads) {
    csvRows.push(headers.map((h) => `"${String(l[h] ?? '').replace(/"/g, '""')}"`).join(','));
  }
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = 'maine-equipment-rentals-leads.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

async function refreshAdminLeads() {
  try {
    const res = await adminFetch('/api/admin/leads');
    if (res.ok) {
      const d = await res.json();
      state.adminLeads = d.leads || [];
      state.adminLeadsLoaded = true;
    }
  } catch {
    // ignore transient error
  }
}

async function refreshAdminAnalytics(range = state.adminAnalyticsRange || '30d') {
  try {
    const res = await adminFetch(`/api/admin/analytics?range=${encodeURIComponent(range)}`);
    if (res.ok) {
      const d = await res.json();
      state.adminAnalytics = d.analytics || null;
      state.adminAnalyticsLoaded = true;
    }
  } catch {
    // ignore transient error
  }
}

async function refreshAdminCrm() {
  try {
    const res = await adminFetch('/api/admin/crm/overview');
    if (res.ok) {
      const d = await res.json();
      state.adminCrm = d || null;
      state.adminCrmLoaded = true;
    }
  } catch {
    // ignore transient error
  }
}

let crmHourlyTimerId = null;

function stopCrmHourlyTimer() {
  if (crmHourlyTimerId) {
    clearInterval(crmHourlyTimerId);
    crmHourlyTimerId = null;
  }
}

async function triggerCrmEzrSync(root, triggerType = 'manual', customOpts = null) {
  if (state.adminCrmSyncing || !window.MERAdminCRM) return;
  if (!state.adminCrm || !state.adminCrm.ezrConfig || !state.adminCrm.ezrConfig.configured) {
    if (triggerType === 'manual') {
      showAdminToast('Add EZRENTOUT_SUBDOMAIN and EZRENTOUT_API_TOKEN in Cloudflare Pages Settings first.', true);
    }
    return;
  }

  const rerenderActiveSyncTab = () => {
    const tabEl = document.getElementById('admin-tab-content');
    if (!tabEl) return;
    if (state.adminTab === 'crm') {
      tabEl.innerHTML = renderAdminCrmTab();
      bindAdminCrmEvents(root);
    } else if (state.adminTab === 'analytics') {
      tabEl.innerHTML = renderAdminAnalyticsTab();
      bindAdminAnalyticsEvents(root);
    }
  };

  let syncOpts = customOpts ? { ...customOpts } : {};
  if (!customOpts && window.MERAdminCRM.computeSyncPresetDates) {
    // Auto-hourly refresh pulls last 14 days of orders + live fleet status quickly; manual default pulls 30d
    const preset = triggerType === 'auto_hourly' ? '7d' : '30d';
    const d = window.MERAdminCRM.computeSyncPresetDates(preset);
    syncOpts = {
      dateFrom: d.dateFrom,
      dateTo: d.dateTo,
      includeOrders: true,
      includeAssets: true,
      includeAccounts: triggerType !== 'auto_hourly',
      includeRefs: triggerType !== 'auto_hourly',
      applyFleetStatus: state.adminCrmApplyFleet !== false
    };
  }

  state.adminCrmSyncCancelRequested = false;
  state.adminCrmSyncing = true;
  state.adminCrmSyncProgress = {
    label: syncOpts.dateFrom
      ? `Connecting read-only to EZRentOut (${syncOpts.dateFrom} → ${syncOpts.dateTo || 'Latest'})…`
      : 'Connecting read-only to EZRentOut…',
    pct: 4
  };
  rerenderActiveSyncTab();

  try {
    const result = await window.MERAdminCRM.runChunkedEzrSync(
      { adminFetch, state },
      {
        ...syncOpts,
        triggerType,
        shouldStop: () => Boolean(state.adminCrmSyncCancelRequested),
        onProgress: (prog) => {
          state.adminCrmSyncProgress = prog;
          rerenderActiveSyncTab();
        }
      }
    );

    state.adminCrmSyncProgress = null;
    state.adminCrmSyncing = false;
    state.adminCrmSyncCancelRequested = false;

    if (result && result.ok) {
      await Promise.all([refreshAdminCrm(), refreshAdminAnalytics(), loadInitialData()]);
      if (state.adminUser) renderAdminShell(root);
      const totalPulled =
        (result.counts.businesses || 0) +
        (result.counts.customers || 0) +
        (result.counts.contacts || 0);
      const rangeSuffix = result.dateFrom ? ` (${result.dateFrom} → ${result.dateTo || 'Latest'})` : '';
      showAdminToast(
        `EZRentOut sync complete${rangeSuffix}: ${result.counts.orders || 0} orders${result.counts.assets ? `, ${result.counts.assets} assets` : ''}${totalPulled ? `, ${totalPulled} accounts` : ''}.`
      );
    } else {
      if (state.adminTab === 'crm' || state.adminTab === 'analytics') renderAdminShell(root);
      if (triggerType === 'manual') {
        showAdminToast((result && result.error) || 'EZRentOut sync failed.', true);
      }
    }
  } catch {
    state.adminCrmSyncProgress = null;
    state.adminCrmSyncing = false;
    state.adminCrmSyncCancelRequested = false;
    if (state.adminTab === 'crm' || state.adminTab === 'analytics') renderAdminShell(root);
    if (triggerType === 'manual') {
      showAdminToast('Network error during EZRentOut sync.', true);
    }
  }
}

function ensureCrmHourlyTimer(root) {
  if (!state.adminUser) {
    stopCrmHourlyTimer();
    return;
  }
  // Immediate stale check (auto-refreshes if configured and last sync >= 1 hour old)
  if (state.adminCrm && state.adminCrm.ezrConfig && state.adminCrm.ezrConfig.configured && state.adminCrm.syncStale) {
    triggerCrmEzrSync(root, 'auto_hourly');
  }
  if (crmHourlyTimerId) return;
  crmHourlyTimerId = setInterval(async () => {
    if (!state.adminUser || document.hidden || state.adminCrmSyncing) return;
    const cfg = state.adminCrm && state.adminCrm.ezrConfig;
    if (!cfg || !cfg.configured) return;
    const lastMs = state.adminCrm.lastSyncAt ? Date.parse(state.adminCrm.lastSyncAt) : 0;
    if (!lastMs || Date.now() - lastMs >= 60 * 60 * 1000) {
      const appRoot = document.getElementById('app-root');
      if (appRoot && window.location.pathname.toLowerCase() === '/admin') {
        await triggerCrmEzrSync(appRoot, 'auto_hourly');
      }
    }
  }, 5 * 60 * 1000); // check every 5 min, triggers sync once >= 60 min elapsed
}

async function renderAdminView(root, { forceVerify = false, refreshLeads = false } = {}) {
  // Verify HttpOnly session once per admin session (or when forced)
  if (!state.adminSessionChecked || forceVerify) {
    try {
      const meRes = await adminFetch('/api/admin/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        state.adminUser = meData.user || null;
        state.adminAllowedEmails = meData.allowedEmails || [];
      } else {
        state.adminUser = null;
        state.adminAllowedEmails = [];
      }
    } catch {
      state.adminUser = null;
    }
    state.adminSessionChecked = true;
  }

  if (!state.adminUser) {
    stopCrmHourlyTimer();
    root.innerHTML = `
      <div class="interior-page" style="max-width:480px;">
        <div class="location-card">
          <div class="location-card-header" style="background:#0c0d0d;">MER Admin Portal Login</div>
          <div class="location-card-body" style="text-align:center;">
            <p style="margin-top:0;color:#555;font-size:14.5px;line-height:1.5;">
              Sign in with your authorized company Google account
            </p>
            <div id="google-signin-btn-wrap" style="display:flex;justify-content:center;align-items:center;min-height:48px;margin:20px 0 12px;">
              <span style="color:#666;font-size:13.5px;">Loading Google Sign-In...</span>
            </div>
            <div id="admin-login-err" style="margin-top:10px;color:#b10000;font-weight:700;font-size:13.5px;text-align:center;"></div>
          </div>
        </div>
      </div>
    `;

    const wrap = document.getElementById('google-signin-btn-wrap');
    const errEl = document.getElementById('admin-login-err');

    try {
      const cfgRes = await fetch('/api/admin/auth-config');
      const cfg = cfgRes.ok ? await cfgRes.json() : {};
      const clientId = (cfg.googleClientId || '').trim();

      if (!clientId) {
        wrap.innerHTML = '';
        errEl.textContent = 'Google Sign-In is not configured yet. Set GOOGLE_CLIENT_ID in Cloudflare Pages settings.';
        return;
      }

      const gsi = await waitForGoogleGsi();
      if (!gsi) {
        wrap.innerHTML = '';
        errEl.textContent = 'Could not load Google Sign-In script. Please disable any script blocker and reload.';
        return;
      }

      wrap.innerHTML = '';
      gsi.initialize({
        client_id: clientId,
        callback: async (response) => {
          errEl.textContent = '';
          if (!response || !response.credential) {
            errEl.textContent = 'Google sign-in was cancelled or returned no credential.';
            return;
          }
          try {
            const res = await adminFetch('/api/admin/google-login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential: response.credential })
            });
            const data = await res.json();
            if (res.ok && data.ok && data.user) {
              state.adminUser = data.user;
              state.adminAllowedEmails = data.allowedEmails || [];
              state.adminSessionChecked = true;
              state.adminTab = 'crm';
              state.adminLeadsLoaded = false;
              state.adminAnalyticsLoaded = false;
              state.adminCrmLoaded = false;
              renderAdminView(root, { refreshLeads: true });
            } else {
              errEl.textContent = data.error || 'Google sign-in failed.';
            }
          } catch {
            errEl.textContent = 'Network error while verifying Google sign-in. Please try again.';
          }
        }
      });

      gsi.renderButton(wrap, {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        width: 320
      });
    } catch {
      wrap.innerHTML = '';
      errEl.textContent = 'Unable to initialize Google Sign-In. Please refresh the page.';
    }
    return;
  }

  // Load leads, CRM, and analytics once on initial entry so KPIs, CRM & Analytics are ready immediately
  const loaders = [];
  if (!state.adminLeadsLoaded || refreshLeads) loaders.push(refreshAdminLeads());
  if (!state.adminAnalyticsLoaded || refreshLeads) loaders.push(refreshAdminAnalytics());
  if (!state.adminCrmLoaded || refreshLeads) loaders.push(refreshAdminCrm());
  if (loaders.length) await Promise.all(loaders);

  renderAdminShell(root);
  ensureCrmHourlyTimer(root);
}

function renderAdminCrmTab() {
  if (!window.MERAdminCRM) {
    return `<div class="admin-panel" style="padding:28px;text-align:center;color:#64748b;">CRM module is loading…</div>`;
  }
  return window.MERAdminCRM.renderCrmTab({
    state,
    leads: state.adminLeads,
    escapeHtml
  });
}

function bindAdminCrmEvents(root) {
  if (!window.MERAdminCRM) return;
  const rerenderTab = () => {
    const tabEl = document.getElementById('admin-tab-content');
    if (tabEl) {
      tabEl.innerHTML = renderAdminCrmTab();
      bindAdminCrmEvents(root);
    } else {
      renderAdminShell(root);
    }
  };
  const reloadCrm = async () => {
    await Promise.all([refreshAdminCrm(), refreshAdminAnalytics()]);
    renderAdminShell(root);
  };

  window.MERAdminCRM.bindCrmEvents(root, {
    state,
    leads: state.adminLeads,
    adminFetch,
    escapeHtml,
    rerender: rerenderTab,
    reloadCrm,
    triggerSync: (type, opts) => triggerCrmEzrSync(root, type, opts),
    showToast: showAdminToast
  });
}

function renderAdminAnalyticsTab() {
  if (!window.MERAnalytics) {
    return `<div class="admin-panel" style="padding:28px;text-align:center;color:#64748b;">Analytics module is loading…</div>`;
  }
  return window.MERAnalytics.renderAnalyticsTab({
    state,
    equipment: state.equipment,
    leads: state.adminLeads,
    categories: HOMEPAGE_CATEGORIES,
    analyticsData: state.adminAnalytics,
    fmtMoney,
    escapeHtml,
    normalizeUnitStatus,
    getCategoryTileImageInfo
  });
}

function bindAdminAnalyticsEvents(root) {
  if (!window.MERAnalytics) return;
  const rerenderTab = () => {
    const tabEl = document.getElementById('admin-tab-content');
    if (tabEl) {
      tabEl.innerHTML = renderAdminAnalyticsTab();
      bindAdminAnalyticsEvents(root);
    } else {
      renderAdminShell(root);
    }
  };

  window.MERAnalytics.bindAnalyticsEvents(root, {
    state,
    equipment: state.equipment,
    leads: state.adminLeads,
    analyticsData: state.adminAnalytics,
    normalizeUnitStatus,
    rerender: rerenderTab,
    onRangeChange: async (nextRange) => {
      await refreshAdminAnalytics(nextRange);
      rerenderTab();
    },
    onJumpCategory: (cat) => {
      state.adminTab = 'inventory';
      state.adminCategory = cat;
      state.adminSearch = '';
      state.adminStatus = '';
      state.adminPage = 1;
      renderAdminShell(root);
      showAdminToast(`Filtered inventory to ${cat}.`);
    },
    onJumpTab: async (tab) => {
      state.adminTab = tab;
      if (tab === 'crm' && !state.adminCrmLoaded) await refreshAdminCrm();
      renderAdminShell(root);
    },
    openDateRangeSync: async () => {
      state.adminTab = 'crm';
      state.adminCrmSubTab = 'sync';
      if (!state.adminCrmLoaded) await refreshAdminCrm();
      renderAdminShell(root);
    },
    triggerSync: async () => {
      if (!state.adminCrmLoaded) await refreshAdminCrm();
      await triggerCrmEzrSync(root, 'manual');
    },
    showToast: showAdminToast
  });
}

function renderAdminShell(root) {
  const catalogUnits = state.equipment.length;
  const ezrAssets = (state.adminCrm && Array.isArray(state.adminCrm.assets) ? state.adminCrm.assets : []);
  const ezrAnalyticsSummary =
    (state.adminCrm && state.adminCrm.analytics && state.adminCrm.analytics.summary) ||
    (state.adminAnalytics && state.adminAnalytics.crm && state.adminAnalytics.crm.summary) ||
    null;
  const ezrBranchStats =
    (state.adminCrm && state.adminCrm.analytics && state.adminCrm.analytics.branchStats) ||
    (state.adminAnalytics && state.adminAnalytics.crm && state.adminAnalytics.crm.branchStats) ||
    [];

  const hasLiveEzrFleet = Boolean(
    ezrAssets.length > 0 || (ezrAnalyticsSummary && ezrAnalyticsSummary.syncedAssets > 0)
  );

  let totalUnits = catalogUnits;
  let availableCount = state.equipment.filter((u) => normalizeUnitStatus(u.status) === 'Available').length;
  let onRentCount = state.equipment.filter((u) => normalizeUnitStatus(u.status) === 'On Rent').length;
  let maintCount = state.equipment.filter((u) => normalizeUnitStatus(u.status) === 'Maintenance').length;
  let manchesterCount = state.equipment.filter((u) => (u.location || '').toLowerCase().includes('manchester')).length;
  let hermonCount = state.equipment.filter((u) => (u.location || '').toLowerCase().includes('hermon')).length;
  let manchesterAvail = 0;
  let hermonAvail = 0;

  if (hasLiveEzrFleet) {
    if (ezrAssets.length > 0) {
      totalUnits = ezrAssets.length;
      availableCount = ezrAssets.filter((a) => a.mapped_status === 'Available' && !a.in_maintenance).length;
      onRentCount = ezrAssets.filter((a) => a.mapped_status === 'On Rent' && !a.in_maintenance).length;
      maintCount = ezrAssets.filter((a) => a.mapped_status === 'Maintenance' || a.in_maintenance === 1).length;
      manchesterCount = ezrAssets.filter((a) => (a.location_name || '').toLowerCase().includes('manchester')).length;
      hermonCount = ezrAssets.filter((a) => (a.location_name || '').toLowerCase().includes('hermon')).length;
      manchesterAvail = ezrAssets.filter((a) => (a.location_name || '').toLowerCase().includes('manchester') && a.mapped_status === 'Available' && !a.in_maintenance).length;
      hermonAvail = ezrAssets.filter((a) => (a.location_name || '').toLowerCase().includes('hermon') && a.mapped_status === 'Available' && !a.in_maintenance).length;
    } else if (ezrAnalyticsSummary) {
      totalUnits = ezrAnalyticsSummary.syncedAssets || catalogUnits;
      availableCount = ezrAnalyticsSummary.assetsAvailable || 0;
      onRentCount = ezrAnalyticsSummary.assetsOnRent || 0;
      maintCount = ezrAnalyticsSummary.assetsMaintenance || 0;
      const mBr = ezrBranchStats.find((b) => b.branch === 'Manchester');
      const hBr = ezrBranchStats.find((b) => b.branch === 'Hermon');
      manchesterCount = mBr ? mBr.totalUnits : 0;
      hermonCount = hBr ? hBr.totalUnits : 0;
      manchesterAvail = mBr ? mBr.available : 0;
      hermonAvail = hBr ? hBr.available : 0;
    }
  }

  const newLeadsCount = state.adminLeads.filter((l) => l.status === 'New').length;
  const totalLeadsCount = state.adminLeads.length;
  const crmAccountsCount = (state.adminCrm && state.adminCrm.orderCoverage && state.adminCrm.orderCoverage.totalAccounts) || (state.adminCrm && state.adminCrm.accounts ? state.adminCrm.accounts.length : 0);
  const crmOpenTasksCount = (state.adminCrm && state.adminCrm.tasks ? state.adminCrm.tasks.filter((t) => t.status !== 'Completed').length : 0);

  const userEmail = state.adminUser ? state.adminUser.email : '';
  const userName = state.adminUser ? state.adminUser.name : '';
  const userPicture = state.adminUser ? sanitizeUrl(state.adminUser.picture, '') : '';

  root.innerHTML = `
    <div class="admin-shell">
      <div class="admin-bar">
        <div class="admin-bar-inner">
          <div class="admin-brand">
            <div>
              <h1 class="admin-brand-title">MAINE EQUIPMENT RENTALS — ADMIN PORTAL</h1>
              <div class="admin-brand-sub">Fleet Inventory, CRM &amp; EZRentOut Sync, Analytics, Pricing &amp; Team Access</div>
            </div>
          </div>
          <div class="admin-bar-right">
            <a href="/" data-nav="/" class="admin-bar-btn">View Live Site ↗</a>
            ${userEmail ? `
              <span class="admin-user-pill" title="${escapeHtml(userEmail)}">
                ${userPicture ? `<img src="${escapeHtml(userPicture)}" alt="" referrerpolicy="no-referrer" class="admin-user-avatar" />` : ''}
                <span>${escapeHtml(userName && userName !== userEmail ? `${userName} (${userEmail})` : userEmail)}</span>
              </span>
            ` : ''}
            <button type="button" class="admin-bar-btn" id="admin-logout-btn">Log Out</button>
          </div>
        </div>
      </div>

      <div class="admin-container">
        <div class="admin-kpi-grid">
          <div class="admin-kpi-card admin-kpi-card--clickable" data-kpi-action="fleet-yards" title="Click to open Live Yard Fleet Locator (Manchester &amp; Hermon)">
            <span class="admin-kpi-label">${hasLiveEzrFleet ? 'Live Fleet (EZRentOut)' : 'Total Fleet'}</span>
            <span class="admin-kpi-value">${totalUnits.toLocaleString('en-US')}</span>
            <div class="admin-kpi-meta">
              <span>Manchester: <strong>${manchesterCount}</strong>${manchesterAvail ? ` (${manchesterAvail} avail)` : ''}</span>
              <span>·</span>
              <span>Hermon: <strong>${hermonCount}</strong>${hermonAvail ? ` (${hermonAvail} avail)` : ''}</span>
            </div>
          </div>

          <div class="admin-kpi-card admin-kpi-card--clickable" data-kpi-action="fleet-on-rent" title="Click to view all units currently On Rent">
            <span class="admin-kpi-label">${hasLiveEzrFleet ? 'Live Fleet Availability' : 'Fleet Availability'}</span>
            <span class="admin-kpi-value">${availableCount.toLocaleString('en-US')} <span style="font-size:15px;font-weight:400;color:#166534;">Available</span></span>
            <div class="admin-kpi-meta">
              <span>On Rent: <strong style="color:#c8102e;">${onRentCount}</strong></span>
              <span>·</span>
              <span>Maintenance: <strong>${maintCount}</strong></span>
            </div>
          </div>

          <div class="admin-kpi-card admin-kpi-card--clickable" data-kpi-action="crm">
            <span class="admin-kpi-label">CRM &amp; EZRentOut</span>
            <span class="admin-kpi-value">${crmAccountsCount.toLocaleString('en-US')} <span style="font-size:14px;font-weight:400;color:#64748b;">Accounts</span></span>
            <div class="admin-kpi-meta">
              <span>${crmOpenTasksCount} open tasks · ${newLeadsCount} new leads</span>
            </div>
          </div>

          <div class="admin-kpi-card admin-kpi-card--clickable" data-kpi-action="analytics">
            <span class="admin-kpi-label">Analytics &amp; Sankey</span>
            <span class="admin-kpi-value">${(state.adminAnalytics && state.adminAnalytics.summary ? state.adminAnalytics.summary.uniqueSessions : 0).toLocaleString('en-US')} <span style="font-size:14px;font-weight:400;color:#64748b;">Sessions</span></span>
            <div class="admin-kpi-meta">
              <span>Fleet flow, revenue &amp; funnels</span>
            </div>
          </div>
        </div>

        <div class="admin-tabs-wrap">
          <div class="admin-tabs" role="tablist">
            <button type="button" role="tab" class="admin-tab ${state.adminTab === 'crm' ? 'active' : ''}" data-admin-tab="crm">
              CRM
              <span class="admin-tab-count">${crmAccountsCount || 'EZR'}</span>
            </button>
            <button type="button" role="tab" class="admin-tab ${state.adminTab === 'analytics' ? 'active' : ''}" data-admin-tab="analytics">
              Analytics
              <span class="admin-tab-count">Sankey</span>
            </button>
            <button type="button" role="tab" class="admin-tab ${state.adminTab === 'inventory' ? 'active' : ''}" data-admin-tab="inventory">
              Equipment &amp; Rates
              <span class="admin-tab-count">${catalogUnits}</span>
            </button>
            <button type="button" role="tab" class="admin-tab ${state.adminTab === 'tiles' ? 'active' : ''}" data-admin-tab="tiles">
              Homepage Photos
              <span class="admin-tab-count">${HOMEPAGE_CATEGORIES.length}</span>
            </button>
            <button type="button" role="tab" class="admin-tab ${state.adminTab === 'leads' ? 'active' : ''}" data-admin-tab="leads">
              Leads &amp; Inquiries
              <span class="admin-tab-count ${newLeadsCount ? 'admin-tab-count--alert' : ''}">${newLeadsCount ? `${newLeadsCount} New` : totalLeadsCount}</span>
            </button>
            <button type="button" role="tab" class="admin-tab ${state.adminTab === 'settings' ? 'active' : ''}" data-admin-tab="settings">
              Team &amp; Settings
            </button>
          </div>
          <div class="admin-btn-group" style="padding-bottom:8px;">
            <button type="button" class="admin-btn admin-btn--sm" id="admin-refresh-btn">↻ Refresh Data</button>
            <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" id="admin-quick-add-btn">+ Add Equipment</button>
          </div>
        </div>

        <div id="admin-tab-content">
          ${state.adminTab === 'inventory' ? renderAdminInventoryTab() : ''}
          ${state.adminTab === 'crm' ? renderAdminCrmTab() : ''}
          ${state.adminTab === 'analytics' ? renderAdminAnalyticsTab() : ''}
          ${state.adminTab === 'tiles' ? renderAdminTilesTab() : ''}
          ${state.adminTab === 'leads' ? renderAdminLeadsTab() : ''}
          ${state.adminTab === 'settings' ? renderAdminSettingsTab() : ''}
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextTab = btn.getAttribute('data-admin-tab');
      state.adminTab = nextTab;
      if (nextTab === 'analytics' && !state.adminAnalyticsLoaded) {
        await refreshAdminAnalytics();
      }
      if (nextTab === 'crm' && !state.adminCrmLoaded) {
        await refreshAdminCrm();
      }
      renderAdminShell(root);
    });
  });

  document.querySelectorAll('[data-kpi-action]').forEach((card) => {
    card.addEventListener('click', async () => {
      const action = card.getAttribute('data-kpi-action');
      if (action === 'fleet-yards') {
        if (hasLiveEzrFleet) {
          state.adminTab = 'crm';
          state.adminCrmSubTab = 'orders';
          state.adminCrmOrdersMode = 'assets';
          state.adminCrmOrderStatus = '';
          state.adminCrmAssetBranch = '';
          if (!state.adminCrmLoaded) await refreshAdminCrm();
        } else {
          state.adminTab = 'inventory';
          state.adminStatus = '';
          state.adminPage = 1;
        }
      } else if (action === 'fleet-on-rent') {
        if (hasLiveEzrFleet) {
          state.adminTab = 'crm';
          state.adminCrmSubTab = 'orders';
          state.adminCrmOrdersMode = 'assets';
          state.adminCrmOrderStatus = onRentCount > 0 ? 'On Rent' : 'Available';
          state.adminCrmAssetBranch = '';
          if (!state.adminCrmLoaded) await refreshAdminCrm();
        } else {
          state.adminTab = 'inventory';
          state.adminStatus = onRentCount > 0 ? 'On Rent' : 'Available';
          state.adminPage = 1;
        }
      } else if (action === 'crm') {
        state.adminTab = 'crm';
        if (!state.adminCrmLoaded) await refreshAdminCrm();
      } else if (action === 'leads-new') {
        state.adminTab = 'leads';
        state.adminLeadStatus = newLeadsCount > 0 ? 'New' : '';
      } else if (action === 'analytics') {
        state.adminTab = 'analytics';
        if (!state.adminAnalyticsLoaded) await refreshAdminAnalytics();
      } else if (action === 'settings') {
        state.adminTab = 'settings';
      }
      renderAdminShell(root);
    });
  });

  const quickAddBtn = document.getElementById('admin-quick-add-btn');
  if (quickAddBtn) {
    quickAddBtn.addEventListener('click', () => openAdminEquipmentModal(null, root));
  }

  const refreshBtn = document.getElementById('admin-refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.textContent = 'Refreshing...';
      await Promise.all([loadInitialData(), refreshAdminLeads(), refreshAdminAnalytics(), refreshAdminCrm()]);
      renderAdminShell(root);
      showAdminToast('Data refreshed from database.');
    });
  }

  const logoutBtn = document.getElementById('admin-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      stopCrmHourlyTimer();
      try {
        await adminFetch('/api/admin/logout', { method: 'POST' });
      } catch {
        // ignore network error
      }
      state.adminUser = null;
      state.adminSessionChecked = true;
      state.adminAllowedEmails = [];
      state.adminLeads = [];
      state.adminLeadsLoaded = false;
      state.adminAnalytics = null;
      state.adminAnalyticsLoaded = false;
      state.adminCrm = null;
      state.adminCrmLoaded = false;
      state.adminSelectedIds = [];
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.disableAutoSelect();
      }
      renderAdminView(root);
    });
  }

  if (state.adminTab === 'inventory') bindAdminInventoryEvents(root);
  if (state.adminTab === 'crm') bindAdminCrmEvents(root);
  if (state.adminTab === 'analytics') bindAdminAnalyticsEvents(root);
  if (state.adminTab === 'tiles') bindAdminTilesEvents(root);
  if (state.adminTab === 'leads') bindAdminLeadsEvents(root);
  if (state.adminTab === 'settings') bindAdminSettingsEvents(root);
}

let _heicToModulePromise = null;

function loadHeicToModule() {
  if (!_heicToModulePromise) {
    _heicToModulePromise = import('/vendor/heic-to.min.js').catch((err) => {
      _heicToModulePromise = null;
      throw err;
    });
  }
  return _heicToModulePromise;
}

function isLikelyHeicFile(file) {
  if (!file) return false;
  const t = (file.type || '').toLowerCase();
  if (t === 'image/heic' || t === 'image/heif' || t === 'image/heic-sequence' || t === 'image/heif-sequence') {
    return true;
  }
  return /\.(heic|heif)$/i.test(file.name || '');
}

async function hasHeicMagicBytes(file) {
  try {
    if (!file || typeof file.slice !== 'function' || file.size < 12) return false;
    const buf = await file.slice(0, 16).arrayBuffer();
    const bytes = new Uint8Array(buf);
    const ftyp = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (ftyp !== 'ftyp') return false;
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    return ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'].includes(brand);
  } catch {
    return false;
  }
}

function decodeBlobViaImageElement(blob, fileName = 'image') {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objUrl)
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error(`Could not decode "${fileName}". Please use JPG, PNG, WebP, or HEIC.`));
    };
    img.src = objUrl;
  });
}

async function decodeHeicWithLibrary(file) {
  const { heicTo } = await loadHeicToModule();
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await heicTo({ blob: file, type: 'bitmap' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => { try { bitmap.close(); } catch { /* ignore */ } }
      };
    } catch {
      // fall through to Blob conversion
    }
  }
  const jpgBlob = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.94 });
  return decodeBlobViaImageElement(jpgBlob, file.name || 'HEIC photo');
}

async function compressImageFileToDataUrl(file, maxWidth = 960, quality = 0.84) {
  const decoded = await decodeImageSource(file);
  try {
    const scale = decoded.width > maxWidth ? maxWidth / decoded.width : 1;
    const w = Math.max(1, Math.round(decoded.width * scale));
    const h = Math.max(1, Math.round(decoded.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(decoded.source, 0, 0, w, h);
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length > 900 * 1024) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.68);
    }
    return dataUrl;
  } finally {
    decoded.cleanup();
  }
}

function formatByteSize(bytes) {
  const n = Number(bytes || 0);
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function canvasToBlobAsync(canvas, mime, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

async function decodeImageSource(file) {
  // Fast native path (works for JPG/PNG/WebP in all browsers, plus native HEIC in Safari)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => { try { bitmap.close(); } catch { /* ignore */ } }
      };
    } catch {
      // fall through to HEIC decoder or Image()
    }
  }

  // Decode HEIC/HEIF (e.g. iPhone photos in Chrome/Firefox/Edge) using self-hosted libheif
  if (isLikelyHeicFile(file) || (await hasHeicMagicBytes(file))) {
    try {
      return await decodeHeicWithLibrary(file);
    } catch (err) {
      throw new Error(`Could not convert HEIC photo "${file.name || 'image'}": ${err?.message || 'unsupported HEIC variant'}`);
    }
  }

  return decodeBlobViaImageElement(file, file.name || 'image');
}

async function optimizeUnitPhotoFile(file, { storageMode = 'd1' } = {}) {
  const isR2 = storageMode === 'r2';
  const maxEdge = isR2 ? 2048 : 1600;
  const maxBytes = isR2 ? 8 * 1024 * 1024 : 580 * 1024;
  const decoded = await decodeImageSource(file);

  try {
    const longest = Math.max(decoded.width, decoded.height);
    const scale = longest > maxEdge ? maxEdge / longest : 1;
    let w = Math.max(1, Math.round(decoded.width * scale));
    let h = Math.max(1, Math.round(decoded.height * scale));

    // If R2 is active and the original file is already high-res WebP/JPEG/PNG within bounds, keep original quality
    const supportedDirect = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (isR2 && scale === 1 && supportedDirect.has(file.type) && file.size <= maxBytes) {
      return {
        blob: file,
        filename: file.name || `photo.${file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'}`,
        width: w,
        height: h,
        contentType: file.type,
        fileSize: file.size
      };
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const renderAt = async (tw, th, mime, q) => {
      canvas.width = tw;
      canvas.height = th;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, tw, th);
      ctx.drawImage(decoded.source, 0, 0, tw, th);
      return canvasToBlobAsync(canvas, mime, q);
    };

    // Prefer modern WebP for superior high-res quality per KB, with JPEG fallback
    let preferredMime = 'image/webp';
    let blob = await renderAt(w, h, preferredMime, isR2 ? 0.90 : 0.88);
    if (!blob || blob.type !== 'image/webp') {
      preferredMime = 'image/jpeg';
      blob = await renderAt(w, h, preferredMime, isR2 ? 0.90 : 0.88);
    }

    // Step quality down gently only if needed to fit within storage limit
    const qualities = [0.84, 0.78, 0.72, 0.65];
    for (const q of qualities) {
      if (blob && blob.size <= maxBytes) break;
      blob = await renderAt(w, h, preferredMime, q);
    }

    // If still above limit (e.g. very high-detail photo in D1 mode), scale down slightly
    if (blob && blob.size > maxBytes) {
      w = Math.max(1, Math.round(w * 0.8));
      h = Math.max(1, Math.round(h * 0.8));
      blob = await renderAt(w, h, preferredMime, 0.78);
    }

    if (!blob) {
      throw new Error('Image processing failed in browser.');
    }

    const ext = preferredMime === 'image/webp' ? 'webp' : 'jpg';
    const baseName = (file.name || 'unit-photo').replace(/\.[^.]+$/, '');
    return {
      blob,
      filename: `${baseName}.${ext}`,
      width: w,
      height: h,
      contentType: blob.type || preferredMime,
      fileSize: blob.size
    };
  } finally {
    decoded.cleanup();
  }
}

function renderAdminTilesTab() {
  const q = (state.adminTileSearch || '').trim().toLowerCase();
  const filterMode = state.adminTileFilter || '';
  const customCount = HOMEPAGE_CATEGORIES.filter((c) => getCategoryTileImageInfo(c).isCustom).length;

  const list = HOMEPAGE_CATEGORIES.filter((cat) => {
    const info = getCategoryTileImageInfo(cat);
    if (q && !cat.label.toLowerCase().includes(q) && !String(cat.id).includes(q)) return false;
    if (filterMode === 'custom' && !info.isCustom) return false;
    if (filterMode === 'default' && info.isCustom) return false;
    return true;
  });

  return `
    <div class="admin-panel">
      <div class="admin-toolbar">
        <div class="admin-toolbar-row">
          <div class="admin-filter-group">
            <input
              type="search"
              id="admin-tile-search"
              class="admin-search-input"
              placeholder="Search homepage unit type buttons..."
              value="${escapeHtml(state.adminTileSearch)}"
            />
            <select id="admin-tile-filter" class="admin-select" aria-label="Filter homepage tiles">
              <option value="">All Buttons (${HOMEPAGE_CATEGORIES.length})</option>
              <option value="custom" ${filterMode === 'custom' ? 'selected' : ''}>Custom Uploaded (${customCount})</option>
              <option value="default" ${filterMode === 'default' ? 'selected' : ''}>Default Photo (${HOMEPAGE_CATEGORIES.length - customCount})</option>
            </select>
          </div>
          <div style="font-size:13px;color:#475569;">
            Upload any photo from your computer/phone or pick from your fleet — updates live on the homepage immediately.
          </div>
        </div>
      </div>

      <input type="file" id="admin-tile-file-input" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" style="display:none;" />

      <div class="admin-tiles-grid">
        ${list.length === 0 ? `
          <div style="grid-column:1/-1;text-align:center;padding:36px;color:#64748b;">
            No homepage category buttons match "${escapeHtml(state.adminTileSearch)}".
          </div>
        ` : list.map((cat) => {
          const info = getCategoryTileImageInfo(cat);
          return `
            <div class="admin-tile-card" data-tile-card-id="${cat.id}">
              <div class="admin-tile-preview" style="background-image: url('${escapeHtml(info.primaryUrl)}'), url('${escapeHtml(info.fallbackUrl)}');">
                <span class="admin-tile-badge ${info.isCustom ? 'admin-tile-badge--custom' : 'admin-tile-badge--default'}">
                  ${info.isCustom ? 'Custom' : 'Default'}
                </span>
                <span class="admin-tile-num">#${cat.id}</span>
                <div class="admin-tile-caption">
                  <small>Browse</small>
                  <strong>${escapeHtml(cat.label)}</strong>
                </div>
              </div>
              <div class="admin-tile-actions">
                <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" data-tile-upload="${cat.id}">
                  Upload Photo
                </button>
                <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" data-tile-pick="${cat.id}">
                  Fleet / URL
                </button>
                ${info.isCustom ? `
                  <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-tile-reset="${cat.id}" title="Reset to default photo" style="flex:0 0 auto;">
                    ↺
                  </button>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function bindAdminTilesEvents(root) {
  const rerenderTiles = (focusId = null) => {
    const tabEl = document.getElementById('admin-tab-content');
    if (tabEl) {
      tabEl.innerHTML = renderAdminTilesTab();
      bindAdminTilesEvents(root);
      if (focusId) {
        const el = document.getElementById(focusId);
        if (el) {
          el.focus();
          if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length);
        }
      }
    }
  };

  const searchEl = document.getElementById('admin-tile-search');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      state.adminTileSearch = e.target.value;
      rerenderTiles('admin-tile-search');
    });
  }

  const filterEl = document.getElementById('admin-tile-filter');
  if (filterEl) {
    filterEl.addEventListener('change', (e) => {
      state.adminTileFilter = e.target.value;
      rerenderTiles();
    });
  }

  let pendingUploadCatId = null;
  const fileInput = document.getElementById('admin-tile-file-input');

  document.querySelectorAll('[data-tile-upload]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pendingUploadCatId = Number(btn.getAttribute('data-tile-upload'));
      if (fileInput) {
        fileInput.value = '';
        fileInput.click();
      }
    });
  });

  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      if (!pendingUploadCatId || !fileInput.files || !fileInput.files[0]) return;
      const catId = pendingUploadCatId;
      const cat = HOMEPAGE_CATEGORIES.find((c) => c.id === catId);
      const uploadBtn = document.querySelector(`[data-tile-upload="${catId}"]`);
      if (uploadBtn) {
        uploadBtn.disabled = true;
        uploadBtn.textContent = 'Uploading...';
      }
      try {
        const dataUrl = await compressImageFileToDataUrl(fileInput.files[0], 960, 0.84);
        const res = await adminFetch(`/api/admin/category-images/${catId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_data: dataUrl })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          state.categoryImages[String(catId)] = {
            url: data.url,
            source: data.source || 'upload',
            updated_at: data.updated_at
          };
          rerenderTiles();
          showAdminToast(`Updated "${cat ? cat.label : `#${catId}`}" homepage photo!`);
        } else {
          showAdminToast(data.error || 'Failed to upload photo.', true);
          rerenderTiles();
        }
      } catch (err) {
        showAdminToast(err.message || 'Could not process image.', true);
        rerenderTiles();
      }
    });
  }

  document.querySelectorAll('[data-tile-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const catId = Number(btn.getAttribute('data-tile-pick'));
      const cat = HOMEPAGE_CATEGORIES.find((c) => c.id === catId);
      if (cat) openAdminTileModal(cat, root, rerenderTiles);
    });
  });

  document.querySelectorAll('[data-tile-reset]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const catId = Number(btn.getAttribute('data-tile-reset'));
      const cat = HOMEPAGE_CATEGORIES.find((c) => c.id === catId);
      if (!confirm(`Reset "${cat ? cat.label : `#${catId}`}" back to its default photo?`)) return;
      const res = await adminFetch(`/api/admin/category-images/${catId}`, { method: 'DELETE' });
      if (res.ok) {
        delete state.categoryImages[String(catId)];
        rerenderTiles();
        showAdminToast(`Reset "${cat ? cat.label : `#${catId}`}" to default photo.`);
      } else {
        showAdminToast('Failed to reset photo.', true);
      }
    });
  });
}

function openAdminTileModal(cat, root, onSaved) {
  const dialog = document.getElementById('admin-eq-modal');
  const titleEl = document.getElementById('admin-eq-modal-title');
  const bodyEl = document.getElementById('admin-eq-modal-body');
  const info = getCategoryTileImageInfo(cat);

  titleEl.textContent = `Homepage Button Photo: ${cat.label}`;

  const matchingUnits = state.equipment.filter(
    (u) => (u.category || '').toLowerCase() === cat.filter.toLowerCase() && u.image_url && !u.image_url.endsWith('.svg')
  );
  const otherUnits = state.equipment.filter(
    (u) => (u.category || '').toLowerCase() !== cat.filter.toLowerCase() && u.image_url && !u.image_url.endsWith('.svg')
  );
  const seenUrls = new Set();
  const fleetChoices = [...matchingUnits, ...otherUnits]
    .filter((u) => {
      const url = sanitizeUrl(u.image_url, '');
      if (!url || seenUrls.has(url)) return false;
      seenUrls.add(url);
      return true;
    })
    .slice(0, 24);

  bodyEl.innerHTML = `
    <div class="admin-modal-preview">
      <img id="admin-tile-modal-preview" src="${escapeHtml(info.primaryUrl)}" alt="${escapeHtml(cat.label)}" data-fallback-equipment="1" />
      <div style="flex:1;">
        <div style="font-weight:700;font-size:13.5px;color:#0f172a;">Button #${cat.id}: ${escapeHtml(cat.label)}</div>
        <div style="font-size:12px;color:#64748b;margin-top:2px;">Paste an image URL below or click any fleet photo to apply it immediately.</div>
      </div>
    </div>

    <form id="admin-tile-url-form" style="margin-bottom:18px;">
      <div class="ds-form-group" style="margin-bottom:10px;">
        <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">Direct Image URL (https://... or /images/...)</label>
        <input type="text" id="admin-tile-url-input" class="ds-input" value="${escapeHtml(info.source === 'url' ? info.primaryUrl : '')}" placeholder="https://example.com/photo.jpg" required />
      </div>
      <div id="admin-tile-modal-err" style="color:#b10000;font-weight:700;font-size:12.5px;margin-bottom:8px;"></div>
      <button type="submit" id="admin-tile-url-save" class="btn-red" style="width:100%;">Save Photo URL</button>
    </form>

    ${fleetChoices.length > 0 ? `
      <div>
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#475569;margin-bottom:8px;">
          Or Pick From Your Fleet (${matchingUnits.length} matching in ${escapeHtml(cat.label)})
        </div>
        <div class="admin-fleet-picker-grid">
          ${fleetChoices.map((u) => {
            const url = sanitizeUrl(u.image_url, '/images/categories/cta1.svg');
            return `
              <button type="button" class="admin-fleet-pick" data-pick-fleet-url="${escapeHtml(url)}" title="${escapeHtml(u.title)}">
                <img src="${escapeHtml(url)}" alt="${escapeHtml(u.title)}" loading="lazy" data-fallback-equipment="1" />
                <span>${escapeHtml(u.title)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : ''}
  `;

  dialog.showModal();

  const urlInput = document.getElementById('admin-tile-url-input');
  const previewImg = document.getElementById('admin-tile-modal-preview');
  const errEl = document.getElementById('admin-tile-modal-err');

  const saveUrl = async (urlVal) => {
    errEl.textContent = '';
    const saveBtn = document.getElementById('admin-tile-url-save');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
    }
    try {
      const res = await adminFetch(`/api/admin/category-images/${cat.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_url: urlVal })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        state.categoryImages[String(cat.id)] = {
          url: data.url,
          source: 'url',
          updated_at: data.updated_at
        };
        dialog.close();
        if (onSaved) onSaved();
        showAdminToast(`Updated "${cat.label}" homepage photo!`);
      } else {
        errEl.textContent = data.error || 'Could not save photo URL.';
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Photo URL';
        }
      }
    } catch {
      errEl.textContent = 'Network error while saving photo.';
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Photo URL';
      }
    }
  };

  if (urlInput && previewImg) {
    urlInput.addEventListener('input', () => {
      previewImg.src = sanitizeUrl(urlInput.value, info.fallbackUrl);
    });
  }

  document.getElementById('admin-tile-url-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = (urlInput.value || '').trim();
    if (!val) return;
    await saveUrl(val);
  });

  document.querySelectorAll('[data-pick-fleet-url]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pickedUrl = btn.getAttribute('data-pick-fleet-url');
      if (pickedUrl) await saveUrl(pickedUrl);
    });
  });
}

function renderAdminInventoryTab() {
  const allCategories = [...new Set([
    ...HOMEPAGE_CATEGORIES.map((c) => c.label),
    ...state.equipment.map((e) => e.category).filter(Boolean)
  ])].sort();

  const filtered = getFilteredAdminEquipment();
  const totalFiltered = filtered.length;
  const perPage = state.adminPerPage === 'all' ? Math.max(1, totalFiltered) : Number(state.adminPerPage || 25);
  const totalPages = Math.max(1, Math.ceil(totalFiltered / perPage));
  if (state.adminPage > totalPages) state.adminPage = totalPages;
  const startIdx = (state.adminPage - 1) * perPage;
  const pageItems = filtered.slice(startIdx, startIdx + perPage);

  const selectedSet = new Set(state.adminSelectedIds.map(String));
  const allPageSelected = pageItems.length > 0 && pageItems.every((u) => selectedSet.has(String(u.id)));
  const hasFilters = Boolean(state.adminSearch || state.adminCategory || state.adminStatus);

  return `
    <div class="admin-panel">
      <div class="admin-toolbar">
        <div class="admin-toolbar-row">
          <div class="admin-filter-group">
            <input
              type="search"
              id="admin-eq-search"
              class="admin-search-input"
              placeholder="Search title, make, model, category, or stock #..."
              value="${escapeHtml(state.adminSearch)}"
            />
            <select id="admin-eq-cat" class="admin-select" aria-label="Filter by category">
              <option value="">All Categories</option>
              ${allCategories.map((c) => `<option value="${escapeHtml(c)}" ${state.adminCategory === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
            <select id="admin-eq-status" class="admin-select" aria-label="Filter by status">
              <option value="">All Statuses</option>
              <option value="Available" ${state.adminStatus === 'Available' ? 'selected' : ''}>Available</option>
              <option value="On Rent" ${state.adminStatus === 'On Rent' ? 'selected' : ''}>On Rent</option>
              <option value="Maintenance" ${state.adminStatus === 'Maintenance' ? 'selected' : ''}>Maintenance</option>
              <option value="Unavailable" ${state.adminStatus === 'Unavailable' ? 'selected' : ''}>Unavailable</option>
            </select>
            <select id="admin-eq-sort" class="admin-select" aria-label="Sort inventory">
              <option value="featured" ${state.adminSort === 'featured' ? 'selected' : ''}>Sort: Featured</option>
              <option value="title-asc" ${state.adminSort === 'title-asc' ? 'selected' : ''}>Title A–Z</option>
              <option value="category" ${state.adminSort === 'category' ? 'selected' : ''}>Category</option>
              <option value="price-asc" ${state.adminSort === 'price-asc' ? 'selected' : ''}>Daily Rate: Low → High</option>
              <option value="price-desc" ${state.adminSort === 'price-desc' ? 'selected' : ''}>Daily Rate: High → Low</option>
              <option value="stock" ${state.adminSort === 'stock' ? 'selected' : ''}>Stock #</option>
            </select>
            ${hasFilters ? `<button type="button" class="admin-btn admin-btn--sm" id="admin-clear-filters-btn">Clear</button>` : ''}
          </div>
          <div class="admin-btn-group">
            <button type="button" class="admin-btn" id="admin-export-csv-btn">Export CSV</button>
          </div>
        </div>
      </div>

      ${state.adminSelectedIds.length > 0 ? `
        <div class="admin-bulk-bar">
          <div>
            <strong>${state.adminSelectedIds.length}</strong> unit${state.adminSelectedIds.length === 1 ? '' : 's'} selected
          </div>
          <div class="admin-btn-group">
            <button type="button" class="admin-btn admin-btn--sm" data-bulk-status="Available">Mark Available</button>
            <button type="button" class="admin-btn admin-btn--sm" data-bulk-status="On Rent">Mark On Rent</button>
            <button type="button" class="admin-btn admin-btn--sm" data-bulk-status="Maintenance">Mark Maintenance</button>
            <button type="button" class="admin-btn admin-btn--sm" id="admin-clear-sel-btn">Deselect</button>
          </div>
        </div>
      ` : ''}

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th style="width:36px;"><input type="checkbox" id="admin-select-all" ${allPageSelected ? 'checked' : ''} aria-label="Select all on page" /></th>
              <th style="width:36px;" title="Featured on catalog">★</th>
              <th>Unit</th>
              <th>Category</th>
              <th>Daily</th>
              <th>Weekend</th>
              <th>Weekly</th>
              <th>Monthly</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${pageItems.length === 0 ? `
              <tr>
                <td colspan="10" style="text-align:center;padding:36px;color:#64748b;">
                  No equipment units match your current filters.
                </td>
              </tr>
            ` : pageItems.map((u) => {
              const st = normalizeUnitStatus(u.status);
              const gallery = getUnitGalleryPhotos(u);
              const imgUrl = gallery[0]?.url || sanitizeUrl(u.image_url, '/images/categories/cta1.svg');
              const photoCount = Array.isArray(u.photos) && u.photos.length > 0 ? u.photos.length : (u.photo_count || 1);
              return `
                <tr>
                  <td>
                    <input type="checkbox" class="admin-row-cb" data-select-id="${escapeHtml(u.id)}" ${selectedSet.has(String(u.id)) ? 'checked' : ''} aria-label="Select ${escapeHtml(u.title)}" />
                  </td>
                  <td>
                    <button type="button" class="admin-star-btn ${u.is_featured ? 'active' : ''}" data-toggle-featured="${escapeHtml(u.id)}" title="${u.is_featured ? 'Featured unit (click to unfeature)' : 'Click to feature'}">
                      ${u.is_featured ? '★' : '☆'}
                    </button>
                  </td>
                  <td>
                    <div class="admin-unit-cell">
                      <button type="button" class="admin-unit-thumb-btn" data-photos-eq="${escapeHtml(u.id)}" title="Manage photos for ${escapeHtml(u.title)}">
                        <img src="${escapeHtml(imgUrl)}" alt="" class="admin-unit-thumb" loading="lazy" data-fallback-equipment="1" />
                        ${photoCount > 1 ? `<span class="admin-thumb-count">${photoCount}</span>` : ''}
                      </button>
                      <div>
                        <div class="admin-unit-title">${escapeHtml(u.title)}</div>
                        <div class="admin-unit-sub">
                          ${u.stock_number ? `<strong>#${escapeHtml(u.stock_number)}</strong> · ` : ''}${escapeHtml(u.make || '')}${u.summary_specs ? ` · ${escapeHtml(u.summary_specs).slice(0, 62)}` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><span class="admin-cat-chip">${escapeHtml(u.category)}</span></td>
                  <td class="admin-rate-cell"><strong>$${fmtMoney(u.daily_rate)}</strong></td>
                  <td class="admin-rate-cell">$${fmtMoney(u.weekend_rate)}</td>
                  <td class="admin-rate-cell"><strong>$${fmtMoney(u.weekly_rate)}</strong></td>
                  <td class="admin-rate-cell"><strong>$${fmtMoney(u.monthly_rate)}</strong></td>
                  <td>
                    <select
                      class="admin-inline-status admin-inline-status--${statusClassSuffix(st)}"
                      data-inline-status="${escapeHtml(u.id)}"
                      aria-label="Status for ${escapeHtml(u.title)}"
                    >
                      ${['Available', 'On Rent', 'Maintenance', 'Unavailable'].map((opt) => `<option value="${opt}" ${st === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                    </select>
                  </td>
                  <td>
                    <div class="admin-row-actions">
                      <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" data-edit-eq="${escapeHtml(u.id)}">Edit</button>
                      <button type="button" class="admin-btn admin-btn--sm" data-photos-eq="${escapeHtml(u.id)}" title="Manage unit photos">📷${photoCount > 1 ? ` ${photoCount}` : ''}</button>
                      <button type="button" class="admin-btn admin-btn--sm" data-dup-eq="${escapeHtml(u.id)}" title="Duplicate unit">Copy</button>
                      <a href="/inventory/${escapeHtml(u.id)}" data-nav="/inventory/${escapeHtml(u.id)}" class="admin-btn admin-btn--sm" title="View on website">View</a>
                      <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-del-eq="${escapeHtml(u.id)}" title="Delete unit">✕</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="admin-pagination">
        <div>
          Showing <strong>${totalFiltered ? startIdx + 1 : 0}–${Math.min(startIdx + perPage, totalFiltered)}</strong> of <strong>${totalFiltered}</strong> units
          ${hasFilters ? ` (filtered from ${state.equipment.length})` : ''}
        </div>
        <div class="admin-btn-group">
          <label style="font-size:12.5px;display:inline-flex;align-items:center;gap:6px;">
            Per page:
            <select id="admin-per-page" class="admin-select" style="padding:4px 8px;font-size:12.5px;">
              ${['25', '50', '100', 'all'].map((n) => `<option value="${n}" ${String(state.adminPerPage) === n ? 'selected' : ''}>${n === 'all' ? 'All' : n}</option>`).join('')}
            </select>
          </label>
          <button type="button" class="admin-btn admin-btn--sm" id="admin-prev-page" ${state.adminPage <= 1 ? 'disabled' : ''}>← Prev</button>
          <span style="font-weight:700;padding:0 4px;">Page ${state.adminPage} / ${totalPages}</span>
          <button type="button" class="admin-btn admin-btn--sm" id="admin-next-page" ${state.adminPage >= totalPages ? 'disabled' : ''}>Next →</button>
        </div>
      </div>
    </div>
  `;
}

function bindAdminInventoryEvents(root) {
  const rerenderTab = (focusId = null) => {
    const tabEl = document.getElementById('admin-tab-content');
    if (tabEl) {
      tabEl.innerHTML = renderAdminInventoryTab();
      bindAdminInventoryEvents(root);
      if (focusId) {
        const el = document.getElementById(focusId);
        if (el) {
          el.focus();
          if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length);
        }
      }
    }
  };

  const searchEl = document.getElementById('admin-eq-search');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      state.adminSearch = e.target.value;
      state.adminPage = 1;
      rerenderTab('admin-eq-search');
    });
  }

  const bindSelectFilter = (id, key) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', (e) => {
        state[key] = e.target.value;
        state.adminPage = 1;
        rerenderTab();
      });
    }
  };
  bindSelectFilter('admin-eq-cat', 'adminCategory');
  bindSelectFilter('admin-eq-status', 'adminStatus');
  bindSelectFilter('admin-eq-sort', 'adminSort');

  const clearBtn = document.getElementById('admin-clear-filters-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.adminSearch = '';
      state.adminCategory = '';
      state.adminStatus = '';
      state.adminPage = 1;
      rerenderTab();
    });
  }

  const perPageEl = document.getElementById('admin-per-page');
  if (perPageEl) {
    perPageEl.addEventListener('change', (e) => {
      state.adminPerPage = e.target.value === 'all' ? 'all' : Number(e.target.value);
      state.adminPage = 1;
      rerenderTab();
    });
  }

  const prevBtn = document.getElementById('admin-prev-page');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (state.adminPage > 1) {
        state.adminPage -= 1;
        rerenderTab();
      }
    });
  }

  const nextBtn = document.getElementById('admin-next-page');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.adminPage += 1;
      rerenderTab();
    });
  }

  // Row selection & Select All
  const selectAllEl = document.getElementById('admin-select-all');
  if (selectAllEl) {
    selectAllEl.addEventListener('change', () => {
      const checked = selectAllEl.checked;
      const pageIds = Array.from(document.querySelectorAll('.admin-row-cb')).map((cb) => cb.getAttribute('data-select-id'));
      const set = new Set(state.adminSelectedIds.map(String));
      pageIds.forEach((id) => {
        if (checked) set.add(String(id));
        else set.delete(String(id));
      });
      state.adminSelectedIds = Array.from(set);
      rerenderTab();
    });
  }

  document.querySelectorAll('.admin-row-cb').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = String(cb.getAttribute('data-select-id'));
      const set = new Set(state.adminSelectedIds.map(String));
      if (cb.checked) set.add(id);
      else set.delete(id);
      state.adminSelectedIds = Array.from(set);
      rerenderTab();
    });
  });

  const clearSelBtn = document.getElementById('admin-clear-sel-btn');
  if (clearSelBtn) {
    clearSelBtn.addEventListener('click', () => {
      state.adminSelectedIds = [];
      rerenderTab();
    });
  }

  // Bulk status updates
  document.querySelectorAll('[data-bulk-status]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextStatus = btn.getAttribute('data-bulk-status');
      const ids = state.adminSelectedIds.map(Number).filter(Boolean);
      if (!ids.length) return;
      const res = await adminFetch('/api/admin/equipment/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, status: nextStatus })
      });
      if (res.ok) {
        state.equipment.forEach((u) => {
          if (ids.includes(Number(u.id))) u.status = nextStatus;
        });
        state.adminSelectedIds = [];
        renderAdminShell(root);
        showAdminToast(`Marked ${ids.length} unit${ids.length === 1 ? '' : 's'} as ${nextStatus}.`);
      } else {
        showAdminToast('Bulk status update failed.', true);
      }
    });
  });

  // Inline 1-click status change
  document.querySelectorAll('[data-inline-status]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const id = sel.getAttribute('data-inline-status');
      const nextStatus = sel.value;
      const res = await adminFetch(`/api/admin/equipment/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        const unit = state.equipment.find((u) => String(u.id) === String(id));
        if (unit) unit.status = nextStatus;
        renderAdminShell(root);
        showAdminToast(`Updated status to "${nextStatus}".`);
      } else {
        showAdminToast('Could not update unit status.', true);
        rerenderTab();
      }
    });
  });

  // Inline 1-click featured toggle
  document.querySelectorAll('[data-toggle-featured]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-toggle-featured');
      const unit = state.equipment.find((u) => String(u.id) === String(id));
      if (!unit) return;
      const nextFeatured = unit.is_featured ? 0 : 1;
      const res = await adminFetch(`/api/admin/equipment/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_featured: Boolean(nextFeatured) })
      });
      if (res.ok) {
        unit.is_featured = nextFeatured;
        rerenderTab();
        showAdminToast(nextFeatured ? 'Added to featured units.' : 'Removed from featured units.');
      } else {
        showAdminToast('Could not update featured state.', true);
      }
    });
  });

  // Edit / Photos / Duplicate / Delete buttons
  document.querySelectorAll('[data-edit-eq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-edit-eq');
      const unit = state.equipment.find((u) => String(u.id) === String(id));
      openAdminEquipmentModal(unit, root, { initialTab: 'details' });
    });
  });

  document.querySelectorAll('[data-photos-eq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-photos-eq');
      const unit = state.equipment.find((u) => String(u.id) === String(id));
      openAdminEquipmentModal(unit, root, { initialTab: 'photos' });
    });
  });

  document.querySelectorAll('[data-dup-eq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-dup-eq');
      const unit = state.equipment.find((u) => String(u.id) === String(id));
      if (!unit) return;
      const clone = { ...unit, id: null, photos: [], title: `${unit.title} (Copy)`, stock_number: '' };
      openAdminEquipmentModal(clone, root, { forceCreate: true, initialTab: 'details' });
    });
  });

  document.querySelectorAll('[data-del-eq]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-eq');
      const unit = state.equipment.find((u) => String(u.id) === String(id));
      if (!confirm(`Delete "${unit ? unit.title : id}" from inventory? This will also delete its uploaded photos and cannot be undone.`)) return;
      const res = await adminFetch(`/api/admin/equipment/${id}`, { method: 'DELETE' });
      if (res.ok) {
        state.adminSelectedIds = state.adminSelectedIds.filter((sid) => String(sid) !== String(id));
        await loadInitialData();
        renderAdminShell(root);
        showAdminToast('Equipment unit deleted.');
      } else {
        showAdminToast('Failed to delete equipment unit.', true);
      }
    });
  });

  const exportBtn = document.getElementById('admin-export-csv-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const list = getFilteredAdminEquipment();
      exportEquipmentCsv(list);
      showAdminToast(`Exported ${list.length} units to CSV.`);
    });
  }
}

function openAdminEquipmentModal(unit, root, { forceCreate = false, initialTab = 'details' } = {}) {
  const dialog = document.getElementById('admin-eq-modal');
  const titleEl = document.getElementById('admin-eq-modal-title');
  const bodyEl = document.getElementById('admin-eq-modal-body');
  const isEdit = Boolean(unit && unit.id && !forceCreate);
  titleEl.textContent = isEdit ? `Edit Unit: ${unit.title}` : 'Add New Rental Equipment';

  const u = unit || {
    title: '', make: 'Wacker Neuson', model: '', year: '', category: 'Excavators', subcategory: '', vehicle_type: 'Excavator',
    condition: 'Rental', stock_number: '', daily_rate: 250, weekend_rate: 375, weekly_rate: 850, monthly_rate: 2200,
    summary_specs: '', general_info: '', fuel_type: 'Diesel', engine: '', horsepower: '', weight: '', lift_capacity: '',
    drive: '', transmission: '', displacement: '',
    image_url: '/images/categories/cta1.svg', photos: [], status: 'Available', is_new: 0, is_featured: 1
  };
  const currentStatus = normalizeUnitStatus(u.status);
  const allCategories = [...new Set([
    ...HOMEPAGE_CATEGORIES.map((c) => c.label),
    ...(u.category ? [u.category] : [])
  ])];
  const allMakes = [...new Set([
    ...BRAND_PARTNERS.map((b) => b.name),
    ...state.equipment.map((e) => e.make).filter(Boolean)
  ])].sort((a, b) => a.localeCompare(b));

  // Fleet photos for optional quick picker
  const fleetPhotoChoices = (() => {
    const seen = new Set();
    const sameCat = state.equipment.filter((e) => e.category === u.category && e.image_url && !e.image_url.endsWith('.svg'));
    const others = state.equipment.filter((e) => e.category !== u.category && e.image_url && !e.image_url.endsWith('.svg'));
    return [...sameCat, ...others]
      .filter((e) => {
        const url = sanitizeUrl(e.image_url, '');
        if (!url || seen.has(url)) return false;
        seen.add(url);
        return true;
      })
      .slice(0, 18);
  })();

  // Editor photo state (for existing units, synced live with API; for new units, queued until save)
  let activeTab = ['details', 'photos', 'specs'].includes(initialTab) ? initialTab : 'details';
  let storageInfo = state.adminStorageStatus || {
    mode: 'd1',
    r2_bound: false,
    max_photo_bytes: 650 * 1024,
    max_photos_per_unit: 20,
    stats: null
  };
  let unitPhotos = isEdit && Array.isArray(u.photos) ? u.photos.map((p) => ({ ...p })) : [];
  let legacyUrl = (() => {
    const raw = sanitizeUrl(u.image_url, '');
    if (!raw || raw === '/images/categories/cta1.svg') return '';
    return raw;
  })();
  let legacyDismissed = false;
  let queuedPhotos = []; // For new unit creation: { tempId, kind: 'file'|'url', blob?, filename?, url, previewUrl, caption, width, height, fileSize, is_primary }
  if (!isEdit && legacyUrl) {
    queuedPhotos.push({
      tempId: `q_${Date.now()}_0`,
      kind: 'url',
      url: legacyUrl,
      previewUrl: legacyUrl,
      caption: '',
      width: null,
      height: null,
      fileSize: 0,
      is_primary: true
    });
  }
  const objectUrlsToRevoke = [];
  let isUploadingPhotos = false;
  let photosDirty = false;
  let dragFromIdx = null;
  let fleetPickerOpen = false;

  const getDisplayPhotos = () => {
    if (!isEdit) {
      return queuedPhotos.map((p, idx) => ({
        ...p,
        id: p.tempId,
        url: p.previewUrl || p.url,
        is_primary: idx === 0,
        isQueued: true
      }));
    }
    if (unitPhotos.length > 0) {
      return unitPhotos.map((p, idx) => ({ ...p, is_primary: idx === 0 || Boolean(p.is_primary) }));
    }
    if (legacyUrl && !legacyDismissed) {
      return [{
        id: '__legacy__',
        url: legacyUrl,
        caption: '',
        is_primary: true,
        isLegacy: true,
        storage_type: 'url',
        file_size: 0
      }];
    }
    return [];
  };

  const getCurrentCoverUrl = () => {
    const list = getDisplayPhotos();
    if (list.length > 0) return list[0].url;
    return '/images/categories/cta1.svg';
  };

  dialog.classList.add('mer-modal--wide');

  bodyEl.innerHTML = `
    <div class="eq-ed-summary">
      <img id="eq-ed-cover-thumb" class="eq-ed-cover-thumb" src="${escapeHtml(getCurrentCoverUrl())}" alt="Cover photo" data-fallback-equipment="1" />
      <div class="eq-ed-summary-meta">
        <div class="eq-ed-summary-title" id="eq-ed-header-title">${escapeHtml(u.title || 'New Equipment Unit')}</div>
        <div class="eq-ed-summary-sub" id="eq-ed-header-sub">
          ${u.stock_number ? `#${escapeHtml(u.stock_number)} · ` : ''}${escapeHtml(u.category || 'Uncategorized')}
        </div>
      </div>
      <div class="eq-ed-summary-actions">
        <span class="eq-ed-pill" id="eq-ed-photo-pill">📷 ${getDisplayPhotos().length} photo${getDisplayPhotos().length === 1 ? '' : 's'}</span>
        ${isEdit ? `<a href="/inventory/${escapeHtml(u.id)}" target="_blank" rel="noopener" class="admin-btn admin-btn--sm">Live Page ↗</a>` : ''}
      </div>
    </div>

    <div class="eq-ed-tabs" role="tablist">
      <button type="button" role="tab" class="eq-ed-tab ${activeTab === 'details' ? 'active' : ''}" data-eq-tab="details" aria-selected="${activeTab === 'details'}">
        Details &amp; Rates
      </button>
      <button type="button" role="tab" class="eq-ed-tab ${activeTab === 'photos' ? 'active' : ''}" data-eq-tab="photos" aria-selected="${activeTab === 'photos'}">
        Photos &amp; Gallery <span class="eq-ed-tab-badge" id="eq-ed-photo-count">${getDisplayPhotos().length}</span>
      </button>
      <button type="button" role="tab" class="eq-ed-tab ${activeTab === 'specs' ? 'active' : ''}" data-eq-tab="specs" aria-selected="${activeTab === 'specs'}">
        Technical Specs
      </button>
    </div>

    <form id="admin-eq-form" novalidate>
      <!-- TAB 1: DETAILS & RATES -->
      <div class="eq-ed-panel ${activeTab === 'details' ? 'active' : ''}" data-eq-panel="details">
        <div class="eq-ed-section">
          <div class="eq-ed-section-title">Unit Identity &amp; Status</div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Full Title *</label>
              <input type="text" id="eq-ed-title-input" name="title" class="ds-input" value="${escapeHtml(u.title)}" placeholder="e.g. Wacker Neuson EZ50 Mini Excavator" required />
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Stock Number</label>
              <input type="text" id="eq-ed-stock-input" name="stock_number" class="ds-input" value="${escapeHtml(u.stock_number || '')}" placeholder="e.g. 3001" />
            </div>
          </div>

          <div class="eq-ed-row-3">
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Make / Brand *</label>
              <input type="text" name="make" class="ds-input" list="admin-eq-make-list" value="${escapeHtml(u.make || '')}" placeholder="e.g. Wacker Neuson" required />
              <datalist id="admin-eq-make-list">
                ${allMakes.map((m) => `<option value="${escapeHtml(m)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Model *</label>
              <input type="text" name="model" class="ds-input" value="${escapeHtml(u.model || '')}" placeholder="e.g. EZ50" required />
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Year</label>
              <input type="number" name="year" class="ds-input" min="1950" max="2035" value="${escapeHtml(u.year ?? '')}" placeholder="e.g. 2025" />
            </div>
          </div>

          <div class="eq-ed-row-3">
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Category *</label>
              <select id="eq-ed-cat-select" name="category" class="ds-select">
                ${allCategories.map((c) => `<option value="${escapeHtml(c)}" ${u.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Status</label>
              <select name="status" class="ds-select">
                <option value="Available" ${currentStatus === 'Available' ? 'selected' : ''}>Available</option>
                <option value="On Rent" ${currentStatus === 'On Rent' ? 'selected' : ''}>On Rent</option>
                <option value="Maintenance" ${currentStatus === 'Maintenance' ? 'selected' : ''}>Maintenance</option>
                <option value="Unavailable" ${currentStatus === 'Unavailable' ? 'selected' : ''}>Unavailable</option>
              </select>
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Condition</label>
              <select name="condition" class="ds-select">
                ${['Rental', 'New', 'Used', 'For Sale'].map((cond) => `<option value="${cond}" ${(u.condition || 'Rental') === cond ? 'selected' : ''}>${cond}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="admin-checkbox-row" style="margin-bottom:0;">
            <label>
              <input type="checkbox" name="is_featured" ${u.is_featured !== 0 ? 'checked' : ''} />
              Featured Unit (prioritized in catalog)
            </label>
            <label>
              <input type="checkbox" name="is_new" ${u.is_new ? 'checked' : ''} />
              Show &ldquo;New&rdquo; Badge
            </label>
          </div>
        </div>

        <div class="eq-ed-section">
          <div class="eq-ed-section-head">
            <div class="eq-ed-section-title" style="margin:0;">Rental Rates</div>
            <button type="button" class="admin-btn admin-btn--sm" id="eq-ed-calc-rates-btn" title="Calculates Weekend (1.5×), Weekly (~3.3×), Monthly (~8.5×) from Daily rate">
              ⚡ Auto-fill from Daily
            </button>
          </div>
          <div class="eq-ed-rates-grid">
            <div class="ds-form-group" style="margin-bottom:0;">
              <label style="font-size:12px;font-weight:700;">Daily ($)</label>
              <input type="number" step="0.01" min="0" name="daily_rate" id="eq-ed-daily" class="ds-input" value="${u.daily_rate ?? ''}" placeholder="0.00" />
            </div>
            <div class="ds-form-group" style="margin-bottom:0;">
              <label style="font-size:12px;font-weight:700;">Weekend ($)</label>
              <input type="number" step="0.01" min="0" name="weekend_rate" id="eq-ed-weekend" class="ds-input" value="${u.weekend_rate ?? ''}" placeholder="0.00" />
            </div>
            <div class="ds-form-group" style="margin-bottom:0;">
              <label style="font-size:12px;font-weight:700;">Weekly ($)</label>
              <input type="number" step="0.01" min="0" name="weekly_rate" id="eq-ed-weekly" class="ds-input" value="${u.weekly_rate ?? ''}" placeholder="0.00" />
            </div>
            <div class="ds-form-group" style="margin-bottom:0;">
              <label style="font-size:12px;font-weight:700;">Monthly ($)</label>
              <input type="number" step="0.01" min="0" name="monthly_rate" id="eq-ed-monthly" class="ds-input" value="${u.monthly_rate ?? ''}" placeholder="0.00" />
            </div>
          </div>
        </div>

        <div class="eq-ed-section" style="margin-bottom:0;">
          <div class="eq-ed-section-title">Listing Description</div>
          <div class="ds-form-group">
            <label style="font-size:12px;font-weight:700;">Summary Specifications Banner</label>
            <input type="text" id="eq-ed-summary-specs" name="summary_specs" class="ds-input" value="${escapeHtml(u.summary_specs || '')}" placeholder="e.g. 14,360 lbs · 6-Way Blade · Open Cab · Diesel" />
          </div>
          <div class="ds-form-group" style="margin-bottom:0;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <label style="font-size:12px;font-weight:700;">General Info (Unit Detail Page)</label>
              <span id="eq-ed-info-count" style="font-size:11.5px;color:#64748b;">${String(u.general_info || '').length} / 4,000</span>
            </div>
            <textarea id="eq-ed-general-info" name="general_info" class="ds-input" rows="4" maxlength="4000" placeholder="Enter unit description, attachments included, jobsite highlights, and operating notes...">${escapeHtml(u.general_info || '')}</textarea>
          </div>
        </div>
      </div>

      <!-- TAB 2: PHOTOS & GALLERY -->
      <div class="eq-ed-panel ${activeTab === 'photos' ? 'active' : ''}" data-eq-panel="photos">
        <div id="eq-ed-storage-banner" class="eq-ed-storage-banner"></div>

        <div class="eq-ed-dropzone" id="eq-ed-dropzone" tabindex="0" role="button" aria-label="Upload high-quality unit photos">
          <input type="file" id="eq-ed-photo-files" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,image/*" multiple style="display:none;" />
          <div class="eq-ed-dropzone-icon">📸</div>
          <div class="eq-ed-dropzone-title">Drag &amp; drop high-resolution photos here</div>
          <div class="eq-ed-dropzone-sub">
            Select multiple JPG, PNG, WebP, or HEIC (iPhone) photos from your computer or phone — or paste (Ctrl/⌘+V). Up to 20 photos per unit.
          </div>
          <div class="eq-ed-dropzone-actions">
            <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" id="eq-ed-choose-files-btn">
              + Select High-Res Photos
            </button>
            <button type="button" class="admin-btn admin-btn--sm" id="eq-ed-toggle-url-btn">
              Add Photo URL
            </button>
            ${fleetPhotoChoices.length > 0 ? `
              <button type="button" class="admin-btn admin-btn--sm" id="eq-ed-toggle-fleet-btn">
                Pick From Fleet
              </button>
            ` : ''}
          </div>
        </div>

        <div id="eq-ed-url-bar" class="eq-ed-url-bar" style="display:none;">
          <input type="text" id="eq-ed-add-url-input" class="ds-input" placeholder="Paste https://... or /images/... photo URL" />
          <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" id="eq-ed-add-url-submit">Add URL</button>
        </div>

        <div id="eq-ed-fleet-picker" class="eq-ed-fleet-picker" style="display:none;">
          <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:8px;">
            Click any fleet photo to add it to this unit&rsquo;s gallery:
          </div>
          <div class="admin-fleet-picker-grid">
            ${fleetPhotoChoices.map((f) => {
              const fUrl = sanitizeUrl(f.image_url, '/images/categories/cta1.svg');
              return `
                <button type="button" class="admin-fleet-pick" data-eq-pick-url="${escapeHtml(fUrl)}" title="${escapeHtml(f.title)}">
                  <img src="${escapeHtml(fUrl)}" alt="${escapeHtml(f.title)}" loading="lazy" data-fallback-equipment="1" />
                  <span>${escapeHtml(f.title)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div id="eq-ed-upload-status" class="eq-ed-upload-status" style="display:none;"></div>

        <div class="eq-ed-gallery-head">
          <div>
            <strong>Unit Photo Gallery</strong>
            <span style="font-size:12px;color:#64748b;margin-left:6px;">Drag cards or use ◀ / ▶ to reorder · First photo is the Cover Photo</span>
          </div>
        </div>

        <div id="eq-ed-photo-grid" class="eq-ed-photo-grid"></div>
      </div>

      <!-- TAB 3: TECHNICAL SPECS -->
      <div class="eq-ed-panel ${activeTab === 'specs' ? 'active' : ''}" data-eq-panel="specs">
        <div class="eq-ed-section" style="margin-bottom:0;">
          <div class="eq-ed-section-head">
            <div class="eq-ed-section-title" style="margin:0;">Machine Specifications</div>
            <button type="button" class="admin-btn admin-btn--sm" id="eq-ed-build-summary-btn">
              ✨ Build Summary Banner from Specs
            </button>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Fuel Type</label>
              <input type="text" name="fuel_type" class="ds-input" list="admin-eq-fuel-list" value="${escapeHtml(u.fuel_type || '')}" placeholder="e.g. Diesel" />
              <datalist id="admin-eq-fuel-list">
                <option value="Diesel"></option>
                <option value="Gasoline"></option>
                <option value="Electric"></option>
                <option value="Propane"></option>
                <option value="Hydraulic"></option>
                <option value="Battery"></option>
                <option value="N/A"></option>
              </datalist>
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Engine</label>
              <input type="text" name="engine" class="ds-input" value="${escapeHtml(u.engine || '')}" placeholder="e.g. Yanmar 3TNV80F" />
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Horsepower</label>
              <input type="text" name="horsepower" class="ds-input" value="${escapeHtml(u.horsepower || '')}" placeholder="e.g. 55 HP" />
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Operating Weight</label>
              <input type="text" name="weight" class="ds-input" value="${escapeHtml(u.weight || '')}" placeholder="e.g. 11,023 lbs" />
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Lift / Load Capacity</label>
              <input type="text" name="lift_capacity" class="ds-input" value="${escapeHtml(u.lift_capacity || '')}" placeholder="e.g. 2,500 lbs" />
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Drive</label>
              <input type="text" name="drive" class="ds-input" value="${escapeHtml(u.drive || '')}" placeholder="e.g. 4WD / Track" />
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Transmission</label>
              <input type="text" name="transmission" class="ds-input" value="${escapeHtml(u.transmission || '')}" placeholder="e.g. Hydrostatic" />
            </div>
            <div class="ds-form-group">
              <label style="font-size:12px;font-weight:700;">Displacement</label>
              <input type="text" name="displacement" class="ds-input" value="${escapeHtml(u.displacement || '')}" placeholder="e.g. 2.2L" />
            </div>
          </div>
          <div class="ds-form-row-2">
            <div class="ds-form-group" style="margin-bottom:0;">
              <label style="font-size:12px;font-weight:700;">Vehicle / Machine Type</label>
              <input type="text" name="vehicle_type" class="ds-input" value="${escapeHtml(u.vehicle_type || u.category || '')}" placeholder="e.g. Excavator" />
            </div>
            <div class="ds-form-group" style="margin-bottom:0;">
              <label style="font-size:12px;font-weight:700;">Subcategory</label>
              <input type="text" name="subcategory" class="ds-input" value="${escapeHtml(u.subcategory || '')}" placeholder="e.g. Mini Excavator" />
            </div>
          </div>
        </div>
      </div>

      <div id="admin-eq-form-err" style="color:#b10000;font-weight:700;font-size:13px;margin:10px 0 0;"></div>
      <div class="eq-ed-footer">
        <button type="button" class="admin-btn" id="eq-ed-cancel-btn">Cancel</button>
        <button type="submit" id="admin-eq-submit-btn" class="btn-red">
          ${isEdit ? 'Save Unit Changes' : 'Create Equipment Unit'}
        </button>
      </div>
    </form>
  `;

  // Sync live header preview & counts
  const syncHeaderMeta = () => {
    const coverImg = document.getElementById('eq-ed-cover-thumb');
    if (coverImg) coverImg.src = getCurrentCoverUrl();
    const list = getDisplayPhotos();
    const countBadge = document.getElementById('eq-ed-photo-count');
    if (countBadge) countBadge.textContent = String(list.length);
    const pill = document.getElementById('eq-ed-photo-pill');
    if (pill) pill.textContent = `📷 ${list.length} photo${list.length === 1 ? '' : 's'}`;

    const titleVal = (document.getElementById('eq-ed-title-input')?.value || '').trim();
    const stockVal = (document.getElementById('eq-ed-stock-input')?.value || '').trim();
    const catVal = (document.getElementById('eq-ed-cat-select')?.value || '').trim();
    const hdrTitle = document.getElementById('eq-ed-header-title');
    const hdrSub = document.getElementById('eq-ed-header-sub');
    if (hdrTitle) hdrTitle.textContent = titleVal || 'New Equipment Unit';
    if (hdrSub) hdrSub.textContent = `${stockVal ? `#${stockVal} · ` : ''}${catVal || 'Uncategorized'}`;
  };

  // Sync local equipment cache whenever live photos change on an existing unit
  const syncUnitPhotosInState = (nextPhotos, nextCoverUrl) => {
    unitPhotos = Array.isArray(nextPhotos) ? nextPhotos : [];
    if (unitPhotos.length > 0) legacyDismissed = false;
    photosDirty = true;
    const eqItem = state.equipment.find((e) => String(e.id) === String(u.id));
    if (eqItem) {
      eqItem.photos = unitPhotos;
      eqItem.photo_count = unitPhotos.length > 0 ? unitPhotos.length : (nextCoverUrl ? 1 : 0);
      if (nextCoverUrl) eqItem.image_url = nextCoverUrl;
    }
    syncHeaderMeta();
    renderPhotoGrid();
  };

  const renderStorageBanner = () => {
    const el = document.getElementById('eq-ed-storage-banner');
    if (!el) return;
    const stats = storageInfo.stats;
    const statsText = stats
      ? `${stats.total_photos} fleet photo${stats.total_photos === 1 ? '' : 's'} stored${stats.total_bytes ? ` (${formatByteSize(stats.total_bytes)})` : ''}`
      : '';
    if (storageInfo.r2_bound) {
      el.className = 'eq-ed-storage-banner eq-ed-storage-banner--r2';
      el.innerHTML = `
        <span class="eq-ed-storage-dot eq-ed-storage-dot--r2"></span>
        <div>
          <strong>Cloudflare R2 Object Storage Active</strong> — Full high-resolution photos up to 10 MB each (zero database bloat).
          ${statsText ? `<span class="eq-ed-storage-stats"> · ${escapeHtml(statsText)}</span>` : ''}
        </div>
      `;
    } else {
      const d1UsedMb = stats && stats.d1_bytes ? (stats.d1_bytes / (1024 * 1024)).toFixed(1) : '0.0';
      el.className = 'eq-ed-storage-banner eq-ed-storage-banner--d1';
      el.innerHTML = `
        <span class="eq-ed-storage-dot eq-ed-storage-dot--d1"></span>
        <div>
          <strong>D1 Database Storage Active</strong> — Photos are automatically optimized to crisp 1600px WebP (~150–300 KB).
          ${stats ? `<span class="eq-ed-storage-stats"> · ${escapeHtml(statsText)} (${d1UsedMb} MB in D1)</span>` : ''}
        </div>
      `;
    }
  };

  const setUploadStatus = (msg, isError = false) => {
    const el = document.getElementById('eq-ed-upload-status');
    if (!el) return;
    if (!msg) {
      el.style.display = 'none';
      el.textContent = '';
      return;
    }
    el.style.display = 'flex';
    el.className = `eq-ed-upload-status ${isError ? 'eq-ed-upload-status--err' : ''}`;
    el.textContent = msg;
  };

  const renderPhotoGrid = () => {
    const grid = document.getElementById('eq-ed-photo-grid');
    if (!grid) return;
    const list = getDisplayPhotos();

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="eq-ed-empty-photos">
          No photos added yet. Drag &amp; drop high-resolution photos above or click <strong>+ Select High-Res Photos</strong>.
        </div>
      `;
      syncHeaderMeta();
      return;
    }

    grid.innerHTML = list.map((p, idx) => {
      const isCover = idx === 0;
      const dims = p.width && p.height ? `${p.width}×${p.height}` : '';
      const sizeStr = formatByteSize(p.file_size || p.fileSize);
      const storageBadge = p.isLegacy ? 'Current' : p.isQueued ? 'Ready' : (p.storage_type === 'r2' ? 'R2' : p.storage_type === 'url' ? 'URL' : 'HD');
      const metaBits = [dims, sizeStr, storageBadge].filter(Boolean).join(' · ');

      return `
        <div class="eq-ed-photo-card ${isCover ? 'eq-ed-photo-card--cover' : ''}" draggable="${p.isLegacy ? 'false' : 'true'}" data-photo-idx="${idx}" data-photo-id="${escapeHtml(p.id)}">
          <div class="eq-ed-photo-thumb-wrap">
            <img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.caption || u.title || 'Unit photo')}" loading="lazy" data-fallback-equipment="1" data-zoom-idx="${idx}" />
            ${isCover ? `<span class="eq-ed-cover-badge">★ Cover</span>` : `<span class="eq-ed-order-badge">#${idx + 1}</span>`}
            <button type="button" class="eq-ed-zoom-btn" data-zoom-idx="${idx}" title="Inspect full size">🔍</button>
          </div>
          <div class="eq-ed-photo-body">
            <input
              type="text"
              class="eq-ed-caption-input"
              data-caption-idx="${idx}"
              value="${escapeHtml(p.caption || '')}"
              placeholder="Caption (e.g. Cab, Side view)..."
              maxlength="160"
              ${p.isLegacy ? 'disabled title="Upload a new photo or add URL to edit captions"' : ''}
            />
            <div class="eq-ed-photo-meta">${escapeHtml(metaBits || 'Photo')}</div>
            <div class="eq-ed-photo-actions">
              ${!isCover ? `<button type="button" class="admin-btn admin-btn--sm eq-ed-cover-btn" data-set-cover-idx="${idx}" title="Make cover photo">★ Cover</button>` : '<span class="eq-ed-primary-lbl">Main photo</span>'}
              <div class="eq-ed-move-group">
                ${list.length > 1 && !p.isLegacy ? `
                  <button type="button" class="admin-btn admin-btn--sm" data-move-idx="${idx}" data-move-dir="-1" ${idx === 0 ? 'disabled' : ''} title="Move left">◀</button>
                  <button type="button" class="admin-btn admin-btn--sm" data-move-idx="${idx}" data-move-dir="1" ${idx === list.length - 1 ? 'disabled' : ''} title="Move right">▶</button>
                ` : ''}
                <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-del-photo-idx="${idx}" title="Remove photo">✕</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Bind photo card actions
    grid.querySelectorAll('[data-zoom-idx]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(el.getAttribute('data-zoom-idx')) || 0;
        openPhotoLightbox(list, idx, document.getElementById('eq-ed-title-input')?.value || u.title);
      });
    });

    grid.querySelectorAll('[data-caption-idx]').forEach((inp) => {
      // Prevent drag while selecting text inside caption input
      inp.addEventListener('focus', () => {
        const card = inp.closest('.eq-ed-photo-card');
        if (card) card.setAttribute('draggable', 'false');
      });
      inp.addEventListener('blur', async () => {
        const card = inp.closest('.eq-ed-photo-card');
        if (card && !list[Number(inp.getAttribute('data-caption-idx'))]?.isLegacy) {
          card.setAttribute('draggable', 'true');
        }
        const idx = Number(inp.getAttribute('data-caption-idx'));
        const item = list[idx];
        const nextCaption = inp.value.trim();
        if (!item || item.isLegacy) return;
        if (!isEdit) {
          if (queuedPhotos[idx]) queuedPhotos[idx].caption = nextCaption;
          return;
        }
        if (nextCaption === (item.caption || '')) return;
        const res = await adminFetch(`/api/admin/equipment/${u.id}/photos/${item.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caption: nextCaption })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          syncUnitPhotosInState(data.photos, data.image_url);
          showAdminToast('Caption saved.');
        } else {
          showAdminToast(data.error || 'Could not save caption.', true);
        }
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          inp.blur();
        }
      });
    });

    const reorderPhotosTo = async (orderedItems, primaryIdOverride = null) => {
      if (!isEdit) {
        queuedPhotos = orderedItems.map((item, i) => ({ ...item, is_primary: i === 0 }));
        renderPhotoGrid();
        syncHeaderMeta();
        return;
      }
      const photoIds = orderedItems.map((p) => Number(p.id)).filter(Boolean);
      if (photoIds.length === 0) return;
      const res = await adminFetch(`/api/admin/equipment/${u.id}/photos/reorder`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photo_ids: photoIds, primary_id: primaryIdOverride || photoIds[0] })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        syncUnitPhotosInState(data.photos, data.image_url);
      } else {
        showAdminToast(data.error || 'Could not reorder photos.', true);
        renderPhotoGrid();
      }
    };

    grid.querySelectorAll('[data-set-cover-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-set-cover-idx'));
        if (idx <= 0 || idx >= list.length) return;
        const source = isEdit ? [...unitPhotos] : [...queuedPhotos];
        const [picked] = source.splice(idx, 1);
        source.unshift(picked);
        await reorderPhotosTo(source, picked.id);
        showAdminToast('Updated cover photo!');
      });
    });

    grid.querySelectorAll('[data-move-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-move-idx'));
        const dir = Number(btn.getAttribute('data-move-dir'));
        const target = idx + dir;
        const source = isEdit ? [...unitPhotos] : [...queuedPhotos];
        if (target < 0 || target >= source.length) return;
        const [moved] = source.splice(idx, 1);
        source.splice(target, 0, moved);
        await reorderPhotosTo(source, source[0]?.id);
      });
    });

    grid.querySelectorAll('[data-del-photo-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-del-photo-idx'));
        const item = list[idx];
        if (!item) return;
        if (!isEdit) {
          queuedPhotos.splice(idx, 1);
          renderPhotoGrid();
          syncHeaderMeta();
          return;
        }
        if (item.isLegacy) {
          legacyDismissed = true;
          legacyUrl = '';
          await adminFetch(`/api/admin/equipment/${u.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...u, image_url: '/images/categories/cta1.svg' })
          }).catch(() => {});
          syncUnitPhotosInState([], '/images/categories/cta1.svg');
          showAdminToast('Removed current photo.');
          return;
        }
        if (!confirm('Remove this photo from the unit gallery?')) return;
        btn.disabled = true;
        const res = await adminFetch(`/api/admin/equipment/${u.id}/photos/${item.id}`, { method: 'DELETE' });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          if ((data.photos || []).length === 0) legacyDismissed = true;
          syncUnitPhotosInState(data.photos, data.image_url);
          showAdminToast('Photo removed.');
        } else {
          showAdminToast(data.error || 'Could not remove photo.', true);
          renderPhotoGrid();
        }
      });
    });

    // HTML5 Drag & Drop Reorder
    grid.querySelectorAll('.eq-ed-photo-card[draggable="true"]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        dragFromIdx = Number(card.getAttribute('data-photo-idx'));
        card.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(dragFromIdx));
        }
      });
      card.addEventListener('dragend', () => {
        dragFromIdx = null;
        grid.querySelectorAll('.eq-ed-photo-card').forEach((c) => c.classList.remove('dragging', 'drag-over'));
      });
      card.addEventListener('dragover', (e) => {
        if (dragFromIdx === null) return;
        e.preventDefault();
        card.classList.add('drag-over');
      });
      card.addEventListener('dragleave', () => {
        card.classList.remove('drag-over');
      });
      card.addEventListener('drop', async (e) => {
        if (dragFromIdx === null) return;
        e.preventDefault();
        card.classList.remove('drag-over');
        const toIdx = Number(card.getAttribute('data-photo-idx'));
        if (Number.isNaN(toIdx) || toIdx === dragFromIdx) return;
        const source = isEdit ? [...unitPhotos] : [...queuedPhotos];
        if (dragFromIdx < 0 || dragFromIdx >= source.length || toIdx < 0 || toIdx >= source.length) return;
        const [moved] = source.splice(dragFromIdx, 1);
        source.splice(toIdx, 0, moved);
        dragFromIdx = null;
        await reorderPhotosTo(source, source[0]?.id);
      });
    });

    syncHeaderMeta();
  };

  // Multi-file upload handler (works for drag/drop, file picker, and paste!)
  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []).filter(
      (f) => f && (f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name || ''))
    );
    if (files.length === 0) {
      setUploadStatus('Please select valid JPG, PNG, WebP, or HEIC image files.', true);
      return;
    }
    if (isUploadingPhotos) return;

    const currentCount = getDisplayPhotos().length;
    const maxAllowed = storageInfo.max_photos_per_unit || 20;
    const remainingSlots = Math.max(0, maxAllowed - currentCount);
    if (remainingSlots <= 0) {
      setUploadStatus(`This unit already has the maximum of ${maxAllowed} photos.`, true);
      return;
    }
    const batch = files.slice(0, remainingSlots);
    isUploadingPhotos = true;

    let addedCount = 0;
    const errors = [];

    for (let i = 0; i < batch.length; i++) {
      const file = batch[i];
      const isHeic = isLikelyHeicFile(file);
      const actionVerb = isHeic
        ? (isEdit ? 'Converting HEIC & uploading' : 'Converting HEIC & preparing')
        : (isEdit ? 'Optimizing & uploading' : 'Optimizing & preparing');
      setUploadStatus(`${actionVerb} photo ${i + 1} of ${batch.length} (${file.name || 'image'})...`);
      try {
        const optimized = await optimizeUnitPhotoFile(file, { storageMode: storageInfo.mode });
        if (!isEdit) {
          const previewUrl = URL.createObjectURL(optimized.blob);
          objectUrlsToRevoke.push(previewUrl);
          queuedPhotos.push({
            tempId: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            kind: 'file',
            blob: optimized.blob,
            filename: optimized.filename,
            previewUrl,
            caption: '',
            width: optimized.width,
            height: optimized.height,
            fileSize: optimized.fileSize,
            is_primary: queuedPhotos.length === 0
          });
          addedCount++;
          renderPhotoGrid();
        } else {
          const fd = new FormData();
          fd.append('file', optimized.blob, optimized.filename);
          fd.append('width', String(optimized.width));
          fd.append('height', String(optimized.height));
          if (unitPhotos.length === 0 && legacyUrl && !legacyDismissed) {
            fd.append('seed_legacy_url', legacyUrl);
          }
          const res = await adminFetch(`/api/admin/equipment/${u.id}/photos`, {
            method: 'POST',
            body: fd
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.ok) {
            addedCount++;
            syncUnitPhotosInState(data.photos, data.image_url);
          } else {
            errors.push(`${file.name || 'photo'}: ${data.error || 'Upload failed'}`);
          }
        }
      } catch (err) {
        errors.push(`${file.name || 'photo'}: ${err.message || 'Could not process image'}`);
      }
    }

    isUploadingPhotos = false;
    if (errors.length > 0) {
      setUploadStatus(`Added ${addedCount} photo${addedCount === 1 ? '' : 's'}. Issues: ${errors.join('; ')}`, true);
    } else if (addedCount > 0) {
      setUploadStatus('');
      showAdminToast(isEdit ? `Uploaded ${addedCount} high-res photo${addedCount === 1 ? '' : 's'}!` : `Queued ${addedCount} photo${addedCount === 1 ? '' : 's'} for upload.`);
    } else {
      setUploadStatus('');
    }
  };

  const handleAddPhotoUrl = async (rawUrl) => {
    const clean = sanitizeUrl(rawUrl, '');
    if (!clean) {
      setUploadStatus('Please enter a valid https:// or /images/... photo URL.', true);
      return;
    }
    if (!isEdit) {
      queuedPhotos.push({
        tempId: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        kind: 'url',
        url: clean,
        previewUrl: clean,
        caption: '',
        width: null,
        height: null,
        fileSize: 0,
        is_primary: queuedPhotos.length === 0
      });
      renderPhotoGrid();
      setUploadStatus('');
      showAdminToast('Added photo URL to gallery.');
      return;
    }
    setUploadStatus('Adding photo URL...');
    const payload = { image_url: clean };
    if (unitPhotos.length === 0 && legacyUrl && !legacyDismissed) {
      payload.seed_legacy_url = legacyUrl;
    }
    const res = await adminFetch(`/api/admin/equipment/${u.id}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      setUploadStatus('');
      syncUnitPhotosInState(data.photos, data.image_url);
      showAdminToast('Photo added to gallery!');
    } else {
      setUploadStatus(data.error || 'Could not add photo URL.', true);
    }
  };

  // Tab switcher
  const switchTab = (nextTab) => {
    activeTab = nextTab;
    bodyEl.querySelectorAll('[data-eq-tab]').forEach((btn) => {
      const isAct = btn.getAttribute('data-eq-tab') === nextTab;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });
    bodyEl.querySelectorAll('[data-eq-panel]').forEach((panel) => {
      panel.classList.toggle('active', panel.getAttribute('data-eq-panel') === nextTab);
    });
  };

  bodyEl.querySelectorAll('[data-eq-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-eq-tab')));
  });

  // Live header updates as user edits Title / Stock / Category
  ['eq-ed-title-input', 'eq-ed-stock-input', 'eq-ed-cat-select'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', syncHeaderMeta);
    if (el) el.addEventListener('change', syncHeaderMeta);
  });

  // General info live character counter
  const infoArea = document.getElementById('eq-ed-general-info');
  const infoCount = document.getElementById('eq-ed-info-count');
  if (infoArea && infoCount) {
    infoArea.addEventListener('input', () => {
      infoCount.textContent = `${infoArea.value.length.toLocaleString('en-US')} / 4,000`;
    });
  }

  // Smart Rate Calculator (1.5x weekend, ~3.3x weekly rounded to $10, ~8.5x monthly rounded to $50)
  const calcRatesBtn = document.getElementById('eq-ed-calc-rates-btn');
  if (calcRatesBtn) {
    calcRatesBtn.addEventListener('click', () => {
      const daily = Number(document.getElementById('eq-ed-daily')?.value || 0);
      if (!daily || daily <= 0) {
        showAdminToast('Enter a Daily rate first to auto-calculate.', true);
        return;
      }
      const wknd = Math.round(daily * 1.5);
      const wk = Math.round((daily * 3.3) / 10) * 10;
      const mo = Math.round((daily * 8.5) / 50) * 50;
      document.getElementById('eq-ed-weekend').value = String(wknd);
      document.getElementById('eq-ed-weekly').value = String(wk);
      document.getElementById('eq-ed-monthly').value = String(mo);
      showAdminToast(`Filled Weekend ($${wknd}), Weekly ($${wk}), Monthly ($${mo}).`);
    });
  }

  // Build Summary Specs Banner helper
  const buildSummaryBtn = document.getElementById('eq-ed-build-summary-btn');
  if (buildSummaryBtn) {
    buildSummaryBtn.addEventListener('click', () => {
      const form = document.getElementById('admin-eq-form');
      if (!form) return;
      const g = (name) => (form.elements[name]?.value || '').trim();
      const parts = [
        g('weight') ? `Weight: ${g('weight')}` : '',
        g('horsepower') ? `${g('horsepower')}` : '',
        g('lift_capacity') ? `Lift: ${g('lift_capacity')}` : '',
        g('engine') ? `Engine: ${g('engine')}` : '',
        g('fuel_type') ? `Fuel: ${g('fuel_type')}` : '',
        g('drive') ? `${g('drive')}` : ''
      ].filter(Boolean);
      if (parts.length === 0) {
        showAdminToast('Fill in at least one technical spec first.', true);
        return;
      }
      const summaryInput = document.getElementById('eq-ed-summary-specs');
      if (summaryInput) {
        summaryInput.value = parts.join(' · ');
        showAdminToast('Updated Summary Specs Banner! Switch to Details to review.');
      }
    });
  }

  // Dropzone & file upload controls
  const fileInput = document.getElementById('eq-ed-photo-files');
  const chooseBtn = document.getElementById('eq-ed-choose-files-btn');
  const dropzone = document.getElementById('eq-ed-dropzone');
  const toggleUrlBtn = document.getElementById('eq-ed-toggle-url-btn');
  const urlBar = document.getElementById('eq-ed-url-bar');
  const urlInput = document.getElementById('eq-ed-add-url-input');
  const urlSubmitBtn = document.getElementById('eq-ed-add-url-submit');
  const toggleFleetBtn = document.getElementById('eq-ed-toggle-fleet-btn');
  const fleetPicker = document.getElementById('eq-ed-fleet-picker');

  if (chooseBtn && fileInput) {
    chooseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.value = '';
      fileInput.click();
    });
  }
  if (fileInput) {
    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files.length > 0) {
        handleFilesSelected(fileInput.files);
      }
    });
  }
  if (dropzone && fileInput) {
    dropzone.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      fileInput.value = '';
      fileInput.click();
    });
    dropzone.addEventListener('dragover', (e) => {
      if (dragFromIdx !== null) return;
      e.preventDefault();
      dropzone.classList.add('eq-ed-dropzone--over');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('eq-ed-dropzone--over');
    });
    dropzone.addEventListener('drop', (e) => {
      if (dragFromIdx !== null) return;
      e.preventDefault();
      dropzone.classList.remove('eq-ed-dropzone--over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFilesSelected(e.dataTransfer.files);
      }
    });
  }

  if (toggleUrlBtn && urlBar) {
    toggleUrlBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = urlBar.style.display === 'none';
      urlBar.style.display = open ? 'flex' : 'none';
      if (open && urlInput) urlInput.focus();
    });
  }
  if (urlSubmitBtn && urlInput) {
    urlSubmitBtn.addEventListener('click', async () => {
      const val = urlInput.value.trim();
      if (!val) return;
      await handleAddPhotoUrl(val);
      urlInput.value = '';
    });
    urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        urlSubmitBtn.click();
      }
    });
  }

  if (toggleFleetBtn && fleetPicker) {
    toggleFleetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fleetPickerOpen = !fleetPickerOpen;
      fleetPicker.style.display = fleetPickerOpen ? 'block' : 'none';
    });
  }
  bodyEl.querySelectorAll('[data-eq-pick-url]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const picked = btn.getAttribute('data-eq-pick-url');
      if (picked) await handleAddPhotoUrl(picked);
    });
  });

  // Clipboard paste support when Photos tab is active
  const onPaste = (e) => {
    if (!dialog.open || activeTab !== 'photos') return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
    const imgFiles = items
      .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
      .map((it) => it.getAsFile())
      .filter(Boolean);
    if (imgFiles.length > 0) {
      e.preventDefault();
      handleFilesSelected(imgFiles);
    }
  };
  document.addEventListener('paste', onPaste);

  const cancelBtn = document.getElementById('eq-ed-cancel-btn');
  if (cancelBtn) cancelBtn.addEventListener('click', () => dialog.close());

  const onDialogClose = () => {
    dialog.classList.remove('mer-modal--wide');
    document.removeEventListener('paste', onPaste);
    objectUrlsToRevoke.forEach((url) => { try { URL.revokeObjectURL(url); } catch { /* ignore */ } });
    dialog.removeEventListener('close', onDialogClose);
    if (photosDirty && state.adminTab === 'inventory') {
      const tabEl = document.getElementById('admin-tab-content');
      if (tabEl) {
        tabEl.innerHTML = renderAdminInventoryTab();
        bindAdminInventoryEvents(root);
      }
    }
  };
  dialog.addEventListener('close', onDialogClose);

  renderStorageBanner();
  renderPhotoGrid();
  dialog.showModal();

  // Fetch fresh storage status & unit photos in background
  adminFetch('/api/admin/storage-status')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.ok) {
        storageInfo = data;
        state.adminStorageStatus = data;
        renderStorageBanner();
      }
    })
    .catch(() => {});

  if (isEdit) {
    adminFetch(`/api/admin/equipment/${u.id}/photos`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.ok && Array.isArray(data.photos)) {
          unitPhotos = data.photos;
          renderPhotoGrid();
        }
      })
      .catch(() => {});
  }

  // Save Unit Form
  document.getElementById('admin-eq-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('admin-eq-form-err');
    const submitBtn = document.getElementById('admin-eq-submit-btn');
    errEl.textContent = '';

    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());

    if (!String(payload.title || '').trim()) {
      switchTab('details');
      errEl.textContent = 'Full Title is required.';
      document.getElementById('eq-ed-title-input')?.focus();
      return;
    }
    if (!String(payload.make || '').trim() || !String(payload.model || '').trim()) {
      switchTab('details');
      errEl.textContent = 'Make / Brand and Model are required.';
      return;
    }

    payload.is_featured = Boolean(e.target.querySelector('input[name="is_featured"]').checked);
    payload.is_new = Boolean(e.target.querySelector('input[name="is_new"]').checked);
    const coverCandidate = getCurrentCoverUrl();
    payload.image_url = coverCandidate.startsWith('blob:') ? '/images/categories/cta1.svg' : coverCandidate;

    submitBtn.disabled = true;
    submitBtn.textContent = isEdit ? 'Saving...' : 'Creating...';

    const url = isEdit ? `/api/admin/equipment/${u.id}` : '/api/admin/equipment';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        errEl.textContent = data.error || 'Failed to save equipment.';
        submitBtn.disabled = false;
        submitBtn.textContent = isEdit ? 'Save Unit Changes' : 'Create Equipment Unit';
        return;
      }

      // If creating a new unit with queued photos, upload them now in order
      if (!isEdit && data.id && queuedPhotos.length > 0) {
        submitBtn.textContent = `Uploading ${queuedPhotos.length} photo${queuedPhotos.length === 1 ? '' : 's'}...`;
        for (let i = 0; i < queuedPhotos.length; i++) {
          const qp = queuedPhotos[i];
          if (qp.kind === 'file' && qp.blob) {
            const pfd = new FormData();
            pfd.append('file', qp.blob, qp.filename || 'photo.webp');
            if (qp.caption) pfd.append('caption', qp.caption);
            if (qp.width) pfd.append('width', String(qp.width));
            if (qp.height) pfd.append('height', String(qp.height));
            if (i === 0) pfd.append('is_primary', '1');
            await adminFetch(`/api/admin/equipment/${data.id}/photos`, { method: 'POST', body: pfd });
          } else if (qp.kind === 'url' && qp.url) {
            await adminFetch(`/api/admin/equipment/${data.id}/photos`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ image_url: qp.url, caption: qp.caption || '', is_primary: i === 0 })
            });
          }
        }
      }

      photosDirty = false;
      dialog.close();
      await loadInitialData();
      renderAdminShell(root);
      showAdminToast(isEdit ? 'Unit changes saved!' : 'New equipment unit created!');
    } catch {
      errEl.textContent = 'Network error while saving equipment.';
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? 'Save Unit Changes' : 'Create Equipment Unit';
    }
  });
}

function renderAdminLeadsTab() {
  const filtered = getFilteredAdminLeads();
  const hasFilters = Boolean(state.adminLeadSearch || state.adminLeadStatus || state.adminLeadType || state.adminLeadBranch);

  return `
    <div class="admin-panel">
      <div class="admin-toolbar">
        <div class="admin-toolbar-row">
          <div class="admin-filter-group">
            <input
              type="search"
              id="admin-lead-search"
              class="admin-search-input"
              placeholder="Search customer name, email, phone, or equipment..."
              value="${escapeHtml(state.adminLeadSearch)}"
            />
            <select id="admin-lead-status-filter" class="admin-select" aria-label="Filter leads by status">
              <option value="">All Statuses</option>
              ${['New', 'Contacted', 'Quoted', 'Booked', 'Archived'].map((st) => `<option value="${st}" ${state.adminLeadStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
            <select id="admin-lead-type-filter" class="admin-select" aria-label="Filter leads by type">
              <option value="">All Types</option>
              ${['quote', 'availability', 'reservation', 'contact', 'careers', 'privacy'].map((t) => `<option value="${t}" ${state.adminLeadType === t ? 'selected' : ''}>${t.charAt(0).toUpperCase() + t.slice(1)}</option>`).join('')}
            </select>
            <select id="admin-lead-branch-filter" class="admin-select" aria-label="Filter leads by branch">
              <option value="">All Branches</option>
              <option value="Manchester" ${state.adminLeadBranch === 'Manchester' ? 'selected' : ''}>Manchester</option>
              <option value="Hermon" ${state.adminLeadBranch === 'Hermon' ? 'selected' : ''}>Hermon</option>
            </select>
            ${hasFilters ? `<button type="button" class="admin-btn admin-btn--sm" id="admin-lead-clear-btn">Clear</button>` : ''}
          </div>
          <div class="admin-btn-group">
            <button type="button" class="admin-btn" id="admin-export-leads-btn">Export Leads CSV</button>
          </div>
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div style="padding:44px 20px;text-align:center;color:#64748b;">
          ${state.adminLeads.length === 0 ? 'No customer inquiries or applications submitted yet.' : 'No leads match your current filters.'}
        </div>
      ` : `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>ID / Date</th>
                <th>Type / Source</th>
                <th>Customer</th>
                <th>Branch</th>
                <th>Equipment / Dates</th>
                <th>Message / Attachment</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((l) => `
                <tr>
                  <td style="white-space:nowrap;">
                    <strong>#${escapeHtml(l.id)}</strong><br/>
                    <span style="font-size:11.5px;color:#64748b;">${escapeHtml(l.created_at || '')}</span>
                  </td>
                  <td>
                    <span class="admin-cat-chip" style="text-transform:uppercase;">${escapeHtml(l.lead_type)}</span>
                    <div style="margin-top:4px;font-size:11.5px;font-weight:700;color:#1e3a5f;">
                      ${escapeHtml(l.referrer_source || 'Direct')}
                    </div>
                    ${l.utm_campaign ? `<div style="font-size:11px;color:#64748b;" title="Campaign">${escapeHtml(l.utm_campaign)}</div>` : (l.referrer_domain ? `<div style="font-size:11px;color:#64748b;">${escapeHtml(l.referrer_domain)}</div>` : '')}
                  </td>
                  <td>
                    <strong>${escapeHtml(l.first_name)} ${escapeHtml(l.last_name)}</strong><br/>
                    <a href="mailto:${escapeHtml(l.email)}" style="color:#0284c7;font-weight:600;">${escapeHtml(l.email)}</a><br/>
                    ${l.phone ? `<a href="tel:${escapeHtml(l.phone)}" style="color:#334155;">${escapeHtml(l.phone)}</a>` : ''}
                  </td>
                  <td style="white-space:nowrap;">${escapeHtml(l.location_preference || 'Manchester')}</td>
                  <td>
                    ${l.equipment_title ? `<strong>${escapeHtml(l.equipment_title)}</strong><br/>` : ''}
                    ${l.start_date ? `<span style="font-size:12px;color:#475569;">${escapeHtml(l.start_date)} → ${escapeHtml(l.end_date || 'TBD')}</span><br/>` : ''}
                    ${l.delivery_option ? `<span style="font-size:12px;color:#64748b;">${escapeHtml(l.delivery_option)}</span>` : ''}
                    ${l.career_interests ? `<div style="font-size:12px;color:#475569;">Interests: ${escapeHtml(l.career_interests)}</div>` : ''}
                  </td>
                  <td style="max-width:300px;">
                    <div style="white-space:pre-line;font-size:13px;color:#334155;">${escapeHtml(l.comments || '—')}</div>
                    ${l.resume_filename && isSafeResumeData(l.resume_data) ? `<button type="button" data-download-lead-id="${escapeHtml(l.id)}" class="admin-btn admin-btn--dark admin-btn--sm" style="margin-top:6px;">📎 ${escapeHtml(l.resume_filename)}</button>` : ''}
                  </td>
                  <td>
                    <select class="admin-select status-${escapeHtml(l.status || 'New')}" data-lead-status="${escapeHtml(l.id)}" style="padding:5px 8px;font-size:12.5px;border-radius:999px;">
                      ${['New', 'Contacted', 'Quoted', 'Booked', 'Archived'].map((st) => `<option value="${st}" ${l.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  </td>
                  <td>
                    <div class="admin-row-actions">
                      <button type="button" class="admin-btn admin-btn--sm" data-lead-to-deal="${escapeHtml(l.id)}" title="Send to CRM Pipeline">→ CRM</button>
                      <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-del-lead="${escapeHtml(l.id)}" title="Delete lead">✕</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="admin-pagination">
          <div>Showing <strong>${filtered.length}</strong> of <strong>${state.adminLeads.length}</strong> submissions</div>
        </div>
      `}
    </div>
  `;
}

function bindAdminLeadsEvents(root) {
  const rerenderLeads = (focusId = null) => {
    const tabEl = document.getElementById('admin-tab-content');
    if (tabEl) {
      tabEl.innerHTML = renderAdminLeadsTab();
      bindAdminLeadsEvents(root);
      if (focusId) {
        const el = document.getElementById(focusId);
        if (el) {
          el.focus();
          if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length);
        }
      }
    }
  };

  const searchEl = document.getElementById('admin-lead-search');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      state.adminLeadSearch = e.target.value;
      rerenderLeads('admin-lead-search');
    });
  }

  const bindSelect = (id, key) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', (e) => {
        state[key] = e.target.value;
        rerenderLeads();
      });
    }
  };
  bindSelect('admin-lead-status-filter', 'adminLeadStatus');
  bindSelect('admin-lead-type-filter', 'adminLeadType');
  bindSelect('admin-lead-branch-filter', 'adminLeadBranch');

  const clearBtn = document.getElementById('admin-lead-clear-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.adminLeadSearch = '';
      state.adminLeadStatus = '';
      state.adminLeadType = '';
      state.adminLeadBranch = '';
      rerenderLeads();
    });
  }

  const exportBtn = document.getElementById('admin-export-leads-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const list = getFilteredAdminLeads();
      exportLeadsCsv(list);
      showAdminToast(`Exported ${list.length} leads to CSV.`);
    });
  }

  document.querySelectorAll('[data-download-lead-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-download-lead-id');
      const lead = state.adminLeads.find((l) => String(l.id) === String(id));
      if (!lead || !isSafeResumeData(lead.resume_data)) return;
      try {
        const commaIdx = lead.resume_data.indexOf(',');
        const header = lead.resume_data.slice(0, commaIdx);
        const mimeMatch = header.match(/^data:([^;]+);base64$/);
        if (!mimeMatch) return;
        const bin = atob(lead.resume_data.slice(commaIdx + 1));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: mimeMatch[1] });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = lead.resume_filename || 'resume';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      } catch {
        showAdminToast('Unable to download attachment.', true);
      }
    });
  });

  document.querySelectorAll('[data-lead-status]').forEach((sel) => {
    sel.addEventListener('change', async (e) => {
      const id = sel.getAttribute('data-lead-status');
      const status = e.target.value;
      const res = await adminFetch(`/api/admin/leads/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        const lead = state.adminLeads.find((l) => String(l.id) === String(id));
        if (lead) lead.status = status;
        renderAdminShell(root);
        showAdminToast(`Lead #${id} marked as ${status}.`);
      } else {
        showAdminToast('Failed to update lead status.', true);
      }
    });
  });

  document.querySelectorAll('[data-lead-to-deal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-lead-to-deal');
      const lead = state.adminLeads.find((l) => String(l.id) === String(id));
      if (!lead || !window.MERAdminCRM) return;
      window.MERAdminCRM.openDealModal(
        {
          state,
          adminFetch,
          escapeHtml,
          reloadCrm: async () => {
            await Promise.all([refreshAdminCrm(), refreshAdminAnalytics()]);
            state.adminTab = 'crm';
            state.adminCrmSubTab = 'pipeline';
            renderAdminShell(root);
          },
          showToast: showAdminToast
        },
        null,
        {
          lead_id: lead.id,
          title: `${lead.first_name || ''} ${lead.last_name || ''} — ${lead.equipment_title || lead.lead_type || 'Rental Inquiry'}`.trim(),
          contact_name: `${lead.first_name || ''} ${lead.last_name || ''}`.trim(),
          email: lead.email || '',
          phone: lead.phone || '',
          equipment_interest: lead.equipment_title || '',
          branch: lead.location_preference || 'Manchester',
          source: 'Website',
          notes: lead.comments || ''
        }
      );
    });
  });

  document.querySelectorAll('[data-del-lead]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-lead');
      if (!confirm(`Permanently delete lead #${id}?`)) return;
      const res = await adminFetch(`/api/admin/leads/${id}`, { method: 'DELETE' });
      if (res.ok) {
        state.adminLeads = state.adminLeads.filter((l) => String(l.id) !== String(id));
        renderAdminShell(root);
        showAdminToast(`Lead #${id} deleted.`);
      } else {
        showAdminToast('Failed to delete lead.', true);
      }
    });
  });
}

function renderAdminSettingsTab() {
  const s = state.settings;
  const currentEmail = (state.adminUser && state.adminUser.email) || '';
  const emails = [...(state.adminAllowedEmails || [])].sort();

  return `
    <div class="admin-settings-grid">
      <div class="admin-card">
        <div class="admin-card-head">
          <h3>Authorized Admin Team (${emails.length})</h3>
          <span style="font-size:12px;color:#cbd5e1;">Google Sign-In Allowlist</span>
        </div>
        <div class="admin-card-body">
          <p style="margin:0 0 12px;font-size:13.5px;color:#475569;">
            Only Google accounts listed below can sign in to the MER Admin Portal. Adding or removing someone takes effect immediately.
          </p>
          <form id="admin-add-email-form" class="admin-team-add-row">
            <input
              type="email"
              id="admin-new-email-input"
              class="ds-input"
              placeholder="name@maineequipmentrentals.com or name@sr1companies.com"
              required
              style="flex:1;"
            />
            <button type="submit" class="admin-btn admin-btn--primary">+ Add User</button>
          </form>
          <div class="admin-team-list">
            ${emails.map((email) => {
              const isSelf = email.toLowerCase() === currentEmail.toLowerCase();
              return `
                <div class="admin-team-item">
                  <div>
                    <span class="admin-team-email">${escapeHtml(email)}</span>
                    ${isSelf ? '<span class="admin-you-badge">You</span>' : ''}
                  </div>
                  ${isSelf
                    ? '<span style="font-size:12px;color:#94a3b8;font-weight:700;">Protected</span>'
                    : `<button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-remove-admin-email="${escapeHtml(email)}">Remove</button>`}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:22px;">
        <div class="admin-card">
          <div class="admin-card-head">
            <h3>Branch Contact &amp; Lead Alerts</h3>
          </div>
          <div class="admin-card-body">
            <form id="admin-settings-form">
              <div class="ds-form-group">
                <label style="font-weight:700;font-size:13px;display:block;margin-bottom:4px;">Lead Notification Email(s)</label>
                <input type="text" name="notification_email" class="ds-input" value="${escapeHtml(s.notification_email || 'rentals@maineequipmentrentals.com')}" />
                <div style="font-size:12px;color:#64748b;margin-top:4px;">Separate multiple emails with commas.</div>
              </div>
              <div class="ds-form-row-2">
                <div class="ds-form-group">
                  <label style="font-weight:700;font-size:13px;display:block;margin-bottom:4px;">Manchester Phone</label>
                  <input type="text" name="manchester_phone" class="ds-input" value="${escapeHtml(s.manchester_phone || '207.621.2160')}" />
                </div>
                <div class="ds-form-group">
                  <label style="font-weight:700;font-size:13px;display:block;margin-bottom:4px;">Hermon Phone</label>
                  <input type="text" name="hermon_phone" class="ds-input" value="${escapeHtml(s.hermon_phone || '207.605.0320')}" />
                </div>
              </div>
              <button type="submit" class="admin-btn admin-btn--primary">Save Contact Settings</button>
              <span id="settings-saved-msg" style="margin-left:12px;color:#166534;font-weight:700;font-size:13.5px;"></span>
            </form>
          </div>
        </div>

        <div class="admin-card">
          <div class="admin-card-head">
            <h3>Price Sheet &amp; Quick Exports</h3>
          </div>
          <div class="admin-card-body">
            <p style="margin:0 0 14px;font-size:13.5px;color:#475569;">
              Access the live interactive price sheet, downloadable PDF, or export full inventory and lead backups to CSV.
            </p>
            <div class="admin-btn-group">
              <a href="/price-sheet" data-nav="/price-sheet" class="admin-btn admin-btn--dark">Interactive Price Sheet</a>
              <a href="/fckimages/pdf/New-Upgraded-Price-list-7-27-2026.pdf" target="_blank" rel="noopener" class="admin-btn">View PDF</a>
              <button type="button" id="regen-pdf-btn" class="admin-btn admin-btn--primary">Sync Price Sheet</button>
              <button type="button" id="settings-export-inv-btn" class="admin-btn">Inventory CSV</button>
              <button type="button" id="settings-export-leads-btn" class="admin-btn">Leads CSV</button>
            </div>
            <div id="pdf-regen-msg" style="margin-top:10px;color:#166534;font-weight:700;font-size:13.5px;"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindAdminSettingsEvents(root) {
  const saveAllowedEmails = async (nextList, successMsg) => {
    const res = await adminFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admin_allowed_emails: nextList.join('\n') })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.allowedEmails)) {
      state.adminAllowedEmails = data.allowedEmails;
      renderAdminShell(root);
      showAdminToast(successMsg);
    } else {
      showAdminToast(data.error || 'Failed to update authorized team.', true);
    }
  };

  const addEmailForm = document.getElementById('admin-add-email-form');
  if (addEmailForm) {
    addEmailForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('admin-new-email-input');
      const email = (input.value || '').trim().toLowerCase();
      if (!email || !email.includes('@')) return;
      if (state.adminAllowedEmails.includes(email)) {
        showAdminToast(`${email} is already authorized.`);
        input.value = '';
        return;
      }
      await saveAllowedEmails([...state.adminAllowedEmails, email], `Added ${email} to Admin Portal.`);
    });
  }

  document.querySelectorAll('[data-remove-admin-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-remove-admin-email');
      if (!confirm(`Revoke Admin Portal access for ${email}?`)) return;
      const nextList = state.adminAllowedEmails.filter((e) => e !== email);
      await saveAllowedEmails(nextList, `Removed ${email} from Admin Portal.`);
    });
  });

  const form = document.getElementById('admin-settings-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msgEl = document.getElementById('settings-saved-msg');
      msgEl.style.color = '#166534';
      msgEl.textContent = 'Saving...';
      const fd = new FormData(form);
      const payload = Object.fromEntries(fd.entries());
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await loadInitialData();
        msgEl.textContent = '✓ Saved!';
        showAdminToast('Contact settings saved.');
      } else {
        msgEl.style.color = '#b10000';
        msgEl.textContent = data.error || 'Failed to save settings.';
        showAdminToast(data.error || 'Failed to save settings.', true);
      }
    });
  }

  const regenBtn = document.getElementById('regen-pdf-btn');
  if (regenBtn) {
    regenBtn.addEventListener('click', async () => {
      const res = await adminFetch('/api/admin/regenerate-pdf', { method: 'POST' });
      if (res.ok) {
        document.getElementById('pdf-regen-msg').textContent = '✓ Price Sheet synced with live rates!';
        showAdminToast('Price Sheet synced with latest rates.');
      }
    });
  }

  const expInv = document.getElementById('settings-export-inv-btn');
  if (expInv) {
    expInv.addEventListener('click', () => {
      exportEquipmentCsv(state.equipment);
      showAdminToast(`Exported ${state.equipment.length} units to CSV.`);
    });
  }

  const expLeads = document.getElementById('settings-export-leads-btn');
  if (expLeads) {
    expLeads.addEventListener('click', () => {
      exportLeadsCsv(state.adminLeads);
      showAdminToast(`Exported ${state.adminLeads.length} leads to CSV.`);
    });
  }
}

// =========================================================
// GLOBAL EVENT LISTENERS & INITIALIZATION
// =========================================================
document.addEventListener('DOMContentLoaded', async () => {
  // Clean up any legacy sessionStorage auth items
  try {
    sessionStorage.removeItem('mer_admin_token');
    sessionStorage.removeItem('mer_admin_user');
  } catch {
    // ignore
  }

  // CSP-compliant image error fallbacks (replaces inline onerror attributes)
  document.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (!img || img.tagName !== 'IMG') return;

      const fallbackSrc = img.getAttribute('data-fallback-src');
      if (fallbackSrc) {
        img.removeAttribute('data-fallback-src');
        img.src = fallbackSrc;
        return;
      }

      if (img.hasAttribute('data-fallback-equipment')) {
        if (img.src.includes('/v1/800x600/')) {
          img.src = img.src.replace('/v1/800x600/', '/v1/300x225/');
        } else {
          img.removeAttribute('data-fallback-equipment');
          img.src = '/images/categories/cta1.svg';
        }
      }
    },
    true
  );

  // Mobile menu button
  const mobileBtn = document.getElementById('mobile-menu-toggle');
  const mainNav = document.getElementById('main-nav');
  if (mobileBtn && mainNav) {
    mobileBtn.addEventListener('click', () => {
      const open = mainNav.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(open));
    });
  }

  // Modal close buttons & light dismiss on backdrop click
  ['lead-modal', 'admin-eq-modal'].forEach((id) => {
    const dlg = document.getElementById(id);
    if (!dlg) return;
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });
  const leadClose = document.getElementById('lead-modal-close');
  if (leadClose) leadClose.addEventListener('click', () => document.getElementById('lead-modal').close());
  const eqClose = document.getElementById('admin-eq-modal-close');
  if (eqClose) eqClose.addEventListener('click', () => document.getElementById('admin-eq-modal').close());

  // Intercept internal SPA links & track outbound phone / PDF clicks
  document.body.addEventListener('click', (e) => {
    const telLink = e.target.closest('a[href^="tel:"]');
    if (telLink) {
      const href = telLink.getAttribute('href') || '';
      const branchLabel = href.includes('6050320') ? 'Hermon (207.605.0320)' : 'Manchester (207.621.2160)';
      trackAnalyticsEvent('phone_click', { label: branchLabel, useBeacon: true });
      return;
    }

    const pdfLink = e.target.closest('a[href$=".pdf"], a[href*=".pdf?"]');
    if (pdfLink) {
      trackAnalyticsEvent('price_sheet_click', { label: 'Price Sheet PDF', useBeacon: true });
      return;
    }

    const link = e.target.closest('a[data-nav]');
    if (link) {
      e.preventDefault();
      const target = link.getAttribute('data-nav') || link.getAttribute('href');
      navigateTo(target);
    }
  });

  window.addEventListener('popstate', () => {
    const route = resolveRoute(window.location.pathname, window.location.search);
    renderView(route);
  });

  await loadInitialData();
  const initialRoute = resolveRoute(window.location.pathname, window.location.search);
  renderView(initialRoute);
});
