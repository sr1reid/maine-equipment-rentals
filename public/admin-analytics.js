/**
 * Maine Equipment Rentals — Admin Portal Executive Analytics & Interactive SVG Studio
 * Powered by live Read-Only EZRentOut Fleet/Order Data + First-Party Website Telemetry.
 * Zero external dependencies, 100% strict-CSP compliant (no inline event handlers).
 * Exposes `window.MERAnalytics` for `/admin` Analytics tab rendering & interactivity.
 */
(function () {
  'use strict';

  const SEGMENT_MAP = {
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
    'Rough Terrian Scissor Lifts': 'Aerial & Lifts',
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

  const SEGMENT_COLORS = {
    'Earthmoving': '#c8102e',
    'Aerial & Lifts': '#1e3a5f',
    'Attachments': '#d97706',
    'Compaction & Concrete': '#2563eb',
    'Trailers & Haul': '#0f766e',
    'Landscaping & Tree': '#15803d',
    'Power, Air & Tools': '#475569'
  };

  const STATUS_COLORS = {
    'Available': '#15803d',
    'On Rent': '#c8102e',
    'Maintenance': '#d97706',
    'Unavailable': '#64748b',
    'Sold': '#334155'
  };

  const ORDER_STATUS_COLORS = {
    'Completed': '#15803d',
    'Rented Out': '#c8102e',
    'Booked': '#2563eb',
    'Returned': '#0f766e',
    'Draft': '#64748b',
    'Sold': '#1e3a5f'
  };

  const TIER_COLORS = {
    '$500+ / day': '#991b1b',
    '$250–$499 / day': '#c8102e',
    '$100–$249 / day': '#2563eb',
    'Under $100 / day': '#0f766e',
    'Call for Rate': '#64748b'
  };

  const PALETTE = [
    '#c8102e', '#1e3a5f', '#0f766e', '#d97706', '#2563eb',
    '#15803d', '#b45309', '#0284c7', '#475569', '#dc2626', '#334155'
  ];

  const TRAFFIC_SOURCE_COLORS = {
    'Direct': '#1e3a5f',
    'Google Organic': '#0f766e',
    'Google Paid': '#15803d',
    'Meta/FB Paid': '#c8102e',
    'Meta/FB Organic': '#2563eb',
    'Website Referral': '#d97706',
    'SR1 Companies': '#7c3aed',
    'Bing/Yahoo': '#0284c7',
    'Email / SMS': '#0d9488',
    'Other Social': '#64748b',
    // Legacy aliases
    'Google': '#0f766e',
    'Facebook': '#2563eb',
    'Instagram': '#2563eb',
    'Referral': '#d97706'
  };

  const CHANNEL_GROUP_COLORS = {
    'Paid Ads': '#c8102e',
    'Organic Search': '#0f766e',
    'Direct Entry': '#1e3a5f',
    'Organic Social': '#2563eb',
    'Referrals': '#d97706',
    'Email & SMS': '#0d9488'
  };

  const UTM_PRESETS = {
    meta_paid: {
      label: 'Meta / Facebook Paid Ad',
      utm_source: 'facebook',
      utm_medium: 'paid_social',
      defaultCampaign: 'spring_rental_ads',
      channel: 'Meta/FB Paid',
      tip: 'Use in Meta Ads Manager URL Parameters so paid clicks are cleanly separated from organic Facebook posts.'
    },
    meta_organic: {
      label: 'Meta / Facebook Organic Post',
      utm_source: 'facebook',
      utm_medium: 'organic_social',
      defaultCampaign: 'fb_page_post',
      channel: 'Meta/FB Organic',
      tip: 'Optional for Facebook/Instagram posts — organic clicks are also auto-detected via referrer and bare fbclid.'
    },
    google_paid: {
      label: 'Google Ads (Paid Search / PMax)',
      utm_source: 'google',
      utm_medium: 'cpc',
      defaultCampaign: 'maine_equipment_search',
      channel: 'Google Paid',
      tip: 'Google Ads auto-tagging (gclid) is already detected automatically; adding UTMs also logs the campaign name.'
    },
    email_sms: {
      label: 'Email Newsletter / SMS Blast',
      utm_source: 'newsletter',
      utm_medium: 'email',
      defaultCampaign: 'monthly_fleet_update',
      channel: 'Email / SMS',
      tip: 'Tag email or Podium SMS links so they do not fall into Direct traffic.'
    },
    partner_referral: {
      label: 'Partner Website / Directory Link',
      utm_source: 'partner_site',
      utm_medium: 'referral',
      defaultCampaign: 'local_directory',
      channel: 'Website Referral',
      tip: 'Most external links are auto-detected via referring domain; add UTMs to track specific listings or QR codes.'
    }
  };

  function getEquipmentSegment(category) {
    return SEGMENT_MAP[category] || 'Power, Air & Tools';
  }

  function getRateTier(dailyRate) {
    const n = Number(dailyRate);
    if (!Number.isFinite(n) || n <= 0) return 'Call for Rate';
    if (n >= 500) return '$500+ / day';
    if (n >= 250) return '$250–$499 / day';
    if (n >= 100) return '$100–$249 / day';
    return 'Under $100 / day';
  }

  function fmtCompactMoney(val) {
    const n = Number(val) || 0;
    if (n >= 1000000) return '$' + (n / 1000000).toFixed(2) + 'M';
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function fmtAxisMoney(val) {
    const n = Number(val) || 0;
    if (n >= 1000000) return '$' + (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1000) return '$' + (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k';
    return '$' + Math.round(n);
  }

  function fmtValue(val, valueType, unitSingular, unitPlural) {
    if (valueType === 'currency') {
      return '$' + Math.round(val).toLocaleString('en-US');
    }
    const n = Math.round(val);
    return `${n.toLocaleString('en-US')} ${n === 1 ? unitSingular : unitPlural}`;
  }

  function fmtShortValue(val, valueType) {
    if (valueType === 'currency') {
      if (val >= 1000000) return '$' + (val / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
      if (val >= 1000) return '$' + (val / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
      return '$' + Math.round(val).toLocaleString('en-US');
    }
    return Math.round(val).toLocaleString('en-US');
  }

  function fmtRelTime(iso) {
    if (!iso) return 'Not synced yet';
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return String(iso);
    const diffMin = Math.round((Date.now() - ms) / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ${diffMin % 60}m ago`;
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function truncateLabel(str, maxLen) {
    const s = String(str || '');
    return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
  }

  function median(nums) {
    if (!nums.length) return 0;
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function getUtilColor(pct) {
    const n = Number(pct) || 0;
    if (n >= 50) return '#15803d';
    if (n >= 25) return '#d97706';
    if (n > 0) return '#1e3a5f';
    return '#94a3b8';
  }

  function filterWeeklySeries(weeklyStats, winKey) {
    const list = Array.isArray(weeklyStats) ? weeklyStats : [];
    if (winKey === '4w') return list.slice(-4);
    if (winKey === '12w') return list.slice(-12);
    if (winKey === '26w') return list.slice(-26);
    return list;
  }

  // =========================================================================
  // CORE SVG SANKEY ENGINE (Multi-Column, Smooth Gradients, Zero Overlaps)
  // =========================================================================
  function renderSankeySvg(cfg, escapeHtml) {
    const {
      id,
      columns = [],
      nodes = [],
      links = [],
      valueType = 'count',
      unitSingular = 'unit',
      unitPlural = 'units',
      width = 1040,
      height = 460
    } = cfg;

    const validLinks = links.filter((l) => Number(l.value) > 0);
    if (!validLinks.length) {
      return `<div class="analytics-empty-box">No flow data available for this selection yet.</div>`;
    }

    const nodeMap = new Map();
    for (const n of nodes) {
      nodeMap.set(n.id, {
        ...n,
        inSum: 0,
        outSum: 0,
        value: 0,
        inLinks: [],
        outLinks: []
      });
    }

    for (const l of validLinks) {
      const s = nodeMap.get(l.source);
      const t = nodeMap.get(l.target);
      if (!s || !t) continue;
      s.outSum += l.value;
      t.inSum += l.value;
      s.outLinks.push(l);
      t.inLinks.push(l);
    }

    const numCols = columns.length;
    const colBuckets = Array.from({ length: numCols }, () => []);
    for (const node of nodeMap.values()) {
      node.value = Math.max(node.inSum, node.outSum);
      if (node.value > 0 && node.col >= 0 && node.col < numCols) {
        colBuckets[node.col].push(node);
      }
    }

    if (colBuckets.some((b) => b.length === 0)) {
      return `<div class="analytics-empty-box">Not enough connected stages to render this Sankey diagram yet.</div>`;
    }

    const isBottomBucket = (lbl) =>
      /^(other|call for rate|general browse|catalog browse|archived|unavailable|unassigned)/i.test(lbl || '');

    for (const bucket of colBuckets) {
      bucket.sort((a, b) => {
        if (a.sortOrder !== undefined && b.sortOrder !== undefined) return a.sortOrder - b.sortOrder;
        const aBot = isBottomBucket(a.label) ? 1 : 0;
        const bBot = isBottomBucket(b.label) ? 1 : 0;
        if (aBot !== bBot) return aBot - bBot;
        return b.value - a.value;
      });
    }

    const topPad = 42;
    const bottomPad = 20;
    const sidePad = numCols >= 4 ? 148 : 168;
    const nodeW = 16;
    const usableH = height - topPad - bottomPad;
    const maxNodesInCol = Math.max(...colBuckets.map((b) => b.length));
    const nodePad = maxNodesInCol > 11 ? 7 : maxNodesInCol > 8 ? 10 : 14;
    const minNodeH = 10;

    const colTotals = colBuckets.map((b) => b.reduce((acc, n) => acc + n.value, 0));
    const grandTotal = colTotals[0] || 1;

    const innerW = width - sidePad * 2 - nodeW;
    const colStep = numCols > 1 ? innerW / (numCols - 1) : 0;

    for (let c = 0; c < numCols; c++) {
      const bucket = colBuckets[c];
      const totalGap = Math.max(0, bucket.length - 1) * nodePad;
      const availForBars = Math.max(40, usableH - totalGap);
      const colSum = colTotals[c] || 1;

      let rawHeights = bucket.map((n) => Math.max(minNodeH, (n.value / colSum) * availForBars));
      const rawTotal = rawHeights.reduce((a, b) => a + b, 0);
      if (rawTotal > availForBars) {
        const shrink = availForBars / rawTotal;
        rawHeights = rawHeights.map((h) => Math.max(4, h * shrink));
      }

      const finalTotalH = rawHeights.reduce((a, b) => a + b, 0) + totalGap;
      let curY = topPad + Math.max(0, (usableH - finalTotalH) / 2);
      const colX = sidePad + c * colStep;

      bucket.forEach((n, idx) => {
        n.x = colX;
        n.y = curY;
        n.h = rawHeights[idx];
        n.outCursor = n.y;
        n.inCursor = n.y;
        curY += n.h + nodePad;
      });
    }

    for (const node of nodeMap.values()) {
      node.outLinks.sort((a, b) => (nodeMap.get(a.target)?.y || 0) - (nodeMap.get(b.target)?.y || 0));
      node.inLinks.sort((a, b) => (nodeMap.get(a.source)?.y || 0) - (nodeMap.get(b.source)?.y || 0));
    }

    const linkGeom = [];
    for (let c = 0; c < numCols - 1; c++) {
      for (const src of colBuckets[c]) {
        const outBase = src.outSum || 1;
        for (const l of src.outLinks) {
          const tgt = nodeMap.get(l.target);
          if (!tgt) continue;
          const sh = (l.value / outBase) * src.h;
          const sy0 = src.outCursor;
          const sy1 = sy0 + sh;
          src.outCursor = sy1;
          linkGeom.push({ link: l, src, tgt, sy0, sy1, ty0: 0, ty1: 0 });
        }
      }
    }

    const geomByPair = new Map();
    for (const g of linkGeom) {
      geomByPair.set(`${g.src.id}>>>${g.tgt.id}`, g);
    }
    for (let c = 1; c < numCols; c++) {
      for (const tgt of colBuckets[c]) {
        const inBase = tgt.inSum || 1;
        for (const l of tgt.inLinks) {
          const g = geomByPair.get(`${l.source}>>>${l.target}`);
          if (!g) continue;
          const th = (l.value / inBase) * tgt.h;
          g.ty0 = tgt.inCursor;
          g.ty1 = g.ty0 + th;
          tgt.inCursor = g.ty1;
        }
      }
    }

    const defs = [];
    const ribbonPaths = [];

    linkGeom.forEach((g, idx) => {
      const gradId = `sk-grad-${id}-${idx}`;
      defs.push(`
        <linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" x1="${(g.src.x + nodeW).toFixed(1)}" y1="0" x2="${g.tgt.x.toFixed(1)}" y2="0">
          <stop offset="0%" stop-color="${g.src.color}" />
          <stop offset="100%" stop-color="${g.tgt.color}" />
        </linearGradient>
      `);

      const x0 = g.src.x + nodeW;
      const x1 = g.tgt.x;
      const mx = (x0 + x1) / 2;
      const d = [
        `M ${x0.toFixed(1)},${g.sy0.toFixed(2)}`,
        `C ${mx.toFixed(1)},${g.sy0.toFixed(2)} ${mx.toFixed(1)},${g.ty0.toFixed(2)} ${x1.toFixed(1)},${g.ty0.toFixed(2)}`,
        `L ${x1.toFixed(1)},${g.ty1.toFixed(2)}`,
        `C ${mx.toFixed(1)},${g.ty1.toFixed(2)} ${mx.toFixed(1)},${g.sy1.toFixed(2)} ${x0.toFixed(1)},${g.sy1.toFixed(2)}`,
        'Z'
      ].join(' ');

      const srcPct = ((g.link.value / (g.src.value || 1)) * 100).toFixed(1);
      const tgtPct = ((g.link.value / (g.tgt.value || 1)) * 100).toFixed(1);
      const totPct = ((g.link.value / grandTotal) * 100).toFixed(1);
      const valDisplay = fmtValue(g.link.value, valueType, unitSingular, unitPlural);

      ribbonPaths.push(`
        <path
          class="sankey-link"
          d="${d}"
          fill="url(#${gradId})"
          data-sankey-link="1"
          data-src="${escapeHtml(g.src.id)}"
          data-tgt="${escapeHtml(g.tgt.id)}"
          data-src-label="${escapeHtml(g.src.label)}"
          data-tgt-label="${escapeHtml(g.tgt.label)}"
          data-val-text="${escapeHtml(valDisplay)}"
          data-src-pct="${srcPct}"
          data-tgt-pct="${tgtPct}"
          data-tot-pct="${totPct}"
        />
      `);
    });

    const headerEls = columns.map((title, c) => {
      const colX = sidePad + c * colStep + nodeW / 2;
      const anchor = c === 0 ? 'start' : c === numCols - 1 ? 'end' : 'middle';
      const tx = c === 0 ? 12 : c === numCols - 1 ? width - 12 : colX;
      return `<text class="sankey-col-title" x="${tx.toFixed(1)}" y="21" text-anchor="${anchor}">${escapeHtml(title)}</text>`;
    });

    const nodeEls = [];
    for (let c = 0; c < numCols; c++) {
      for (const n of colBuckets[c]) {
        const pct = ((n.value / (colTotals[c] || 1)) * 100).toFixed(1);
        const valText = fmtValue(n.value, valueType, unitSingular, unitPlural);
        const shortVal = fmtShortValue(n.value, valueType);
        const midY = n.y + n.h / 2;
        const maxChars = c === 0 || c === numCols - 1 ? 22 : 19;
        const dispLabel = truncateLabel(n.label, maxChars);

        let labelMarkup = '';
        if (c === 0) {
          const lx = n.x - 10;
          labelMarkup = `
            <text class="sankey-node-label" x="${lx.toFixed(1)}" y="${(midY - 2).toFixed(1)}" text-anchor="end">${escapeHtml(dispLabel)}</text>
            <text class="sankey-node-sub" x="${lx.toFixed(1)}" y="${(midY + 11).toFixed(1)}" text-anchor="end">${escapeHtml(shortVal)} · ${pct}%</text>
          `;
        } else if (c === numCols - 1) {
          const lx = n.x + nodeW + 10;
          labelMarkup = `
            <text class="sankey-node-label" x="${lx.toFixed(1)}" y="${(midY - 2).toFixed(1)}" text-anchor="start">${escapeHtml(dispLabel)}</text>
            <text class="sankey-node-sub" x="${lx.toFixed(1)}" y="${(midY + 11).toFixed(1)}" text-anchor="start">${escapeHtml(shortVal)} · ${pct}%</text>
          `;
        } else {
          const lx = n.x + nodeW + 8;
          const approxW = Math.min(156, Math.max(76, dispLabel.length * 6.5 + 14));
          const pillH = n.h >= 24 ? 28 : 18;
          const pillY = midY - pillH / 2;
          labelMarkup = `
            <rect class="sankey-label-pill" x="${(lx - 5).toFixed(1)}" y="${pillY.toFixed(1)}" width="${approxW.toFixed(1)}" height="${pillH}" rx="4" />
            ${
              n.h >= 24
                ? `
                  <text class="sankey-node-label" x="${lx.toFixed(1)}" y="${(midY - 2).toFixed(1)}" text-anchor="start">${escapeHtml(dispLabel)}</text>
                  <text class="sankey-node-sub" x="${lx.toFixed(1)}" y="${(midY + 10).toFixed(1)}" text-anchor="start">${escapeHtml(shortVal)} · ${pct}%</text>
                `
                : `<text class="sankey-node-label sankey-node-label--sm" x="${lx.toFixed(1)}" y="${(midY + 3.5).toFixed(1)}" text-anchor="start">${escapeHtml(truncateLabel(n.label, 15))} (${escapeHtml(shortVal)})</text>`
            }
          `;
        }

        const clickableAttr = n.filterCategory ? ` data-filter-category="${escapeHtml(n.filterCategory)}"` : '';

        nodeEls.push(`
          <g
            class="sankey-node ${n.filterCategory ? 'sankey-node--clickable' : ''}"
            data-sankey-node="${escapeHtml(n.id)}"
            data-node-label="${escapeHtml(n.label)}"
            data-node-col="${escapeHtml(columns[c] || '')}"
            data-node-val="${escapeHtml(valText)}"
            data-node-pct="${pct}"
            ${clickableAttr}
          >
            <rect
              class="sankey-node-rect"
              x="${n.x.toFixed(1)}"
              y="${n.y.toFixed(2)}"
              width="${nodeW}"
              height="${Math.max(4, n.h).toFixed(2)}"
              rx="3"
              fill="${n.color}"
            />
            ${labelMarkup}
          </g>
        `);
      }
    }

    return `
      <div class="sankey-stage" data-sankey-root="${escapeHtml(id)}">
        <svg
          id="sankey-svg-${escapeHtml(id)}"
          class="sankey-svg"
          viewBox="0 0 ${width} ${height}"
          role="img"
          aria-label="${escapeHtml(columns.join(' to '))} Sankey diagram"
        >
          <defs>${defs.join('')}</defs>
          <g class="sankey-headers">${headerEls.join('')}</g>
          <g class="sankey-links">${ribbonPaths.join('')}</g>
          <g class="sankey-nodes">${nodeEls.join('')}</g>
        </svg>
        <div class="sankey-tooltip" data-sankey-tooltip="${escapeHtml(id)}" hidden></div>
      </div>
    `;
  }

  // =========================================================================
  // NEW: WEEKLY RENTAL PERFORMANCE INTERACTIVE SVG CHARTS
  // =========================================================================
  function renderWeeklyPerformanceSvg(weeklySeries, mode, escapeHtml) {
    const series = Array.isArray(weeklySeries) ? weeklySeries : [];
    if (!series.length) {
      return `
        <div class="analytics-live-empty">
          <div class="analytics-live-empty-title">No Weekly Rental Orders Synced Yet</div>
          <p class="analytics-live-empty-desc">
            Click <strong>↻ Sync Latest from EZRentOut</strong> above to pull multi-week rental order history and unlock weekly revenue, order volume, and branch split graphs.
          </p>
        </div>
      `;
    }

    const W = 980;
    const H = 300;
    const padL = 62;
    const padR = mode === 'branch' ? 24 : 56;
    const padT = 28;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const n = series.length;
    const slotW = plotW / Math.max(1, n);
    const barW = Math.max(12, Math.min(54, slotW * 0.56));

    // Left axis (bars) + Right axis (overlay line)
    let maxBar = 1;
    let maxLine = 1;
    if (mode === 'revenue') {
      maxBar = Math.max(500, ...series.map((w) => Number(w.revenue) || 0)) * 1.12;
      maxLine = Math.max(4, ...series.map((w) => Number(w.orders) || 0)) * 1.18;
    } else if (mode === 'units') {
      maxBar = Math.max(4, ...series.map((w) => Number(w.unitsRented) || 0)) * 1.15;
      maxLine = Math.max(200, ...series.map((w) => Number(w.avgOrderValue) || 0)) * 1.18;
    } else {
      maxBar = Math.max(500, ...series.map((w) => (Number(w.manchesterRevenue) || 0) + (Number(w.hermonRevenue) || 0) + (Number(w.otherRevenue) || 0))) * 1.12;
    }

    // 4-week rolling average for Revenue mode
    const rollingAvg = series.map((_, idx) => {
      const slice = series.slice(Math.max(0, idx - 3), idx + 1);
      const sum = slice.reduce((s, x) => s + (Number(x.revenue) || 0), 0);
      return sum / slice.length;
    });

    // Horizontal Grid & Left/Right Y-Axis Ticks
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    const gridHtml = ticks
      .map((t) => {
        const y = padT + plotH - t * plotH;
        const leftLbl = mode === 'units' ? Math.round(t * maxBar) : fmtAxisMoney(t * maxBar);
        let rightTick = '';
        if (mode === 'revenue') {
          rightTick = `<text x="${W - padR + 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="start" class="analytics-axis-label analytics-axis-label--navy">${Math.round(t * maxLine)} ord</text>`;
        } else if (mode === 'units') {
          rightTick = `<text x="${W - padR + 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="start" class="analytics-axis-label analytics-axis-label--navy">${fmtAxisMoney(t * maxLine)}</text>`;
        }
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="${t === 0 ? '0' : '3 3'}" />
          <text x="${padL - 10}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="analytics-axis-label">${escapeHtml(String(leftLbl))}</text>
          ${rightTick}
        `;
      })
      .join('');

    const barsHtml = [];
    const linePts = [];
    const avgPts = [];
    const xLabels = [];
    const hoverCols = [];

    const labelEvery = n > 18 ? 3 : n > 11 ? 2 : 1;

    series.forEach((w, i) => {
      const cx = padL + slotW * i + slotW / 2;
      const rev = Number(w.revenue) || 0;
      const ord = Number(w.orders) || 0;
      const units = Number(w.unitsRented) || 0;
      const aov = Number(w.avgOrderValue) || 0;
      const man = Number(w.manchesterRevenue) || 0;
      const her = Number(w.hermonRevenue) || 0;
      const oth = Number(w.otherRevenue) || 0;

      if (mode === 'revenue') {
        const h = Math.max(rev > 0 ? 3 : 0, (rev / maxBar) * plotH);
        const y = padT + plotH - h;
        barsHtml.push(`
          <rect
            class="weekly-bar"
            x="${(cx - barW / 2).toFixed(1)}"
            y="${y.toFixed(1)}"
            width="${barW.toFixed(1)}"
            height="${h.toFixed(1)}"
            rx="4"
            fill="url(#mer-wk-rev-grad)"
          />
          ${n <= 12 && rev > 0 ? `<text x="${cx.toFixed(1)}" y="${Math.max(padT - 4, y - 6).toFixed(1)}" text-anchor="middle" class="analytics-bar-val">${fmtAxisMoney(rev)}</text>` : ''}
        `);

        const yOrd = padT + plotH - (ord / maxLine) * plotH;
        linePts.push({ x: cx, y: yOrd, val: ord });

        const yAvg = padT + plotH - (rollingAvg[i] / maxBar) * plotH;
        avgPts.push({ x: cx, y: yAvg });
      } else if (mode === 'units') {
        const h = Math.max(units > 0 ? 3 : 0, (units / maxBar) * plotH);
        const y = padT + plotH - h;
        barsHtml.push(`
          <rect
            class="weekly-bar"
            x="${(cx - barW / 2).toFixed(1)}"
            y="${y.toFixed(1)}"
            width="${barW.toFixed(1)}"
            height="${h.toFixed(1)}"
            rx="4"
            fill="#0f766e"
            opacity="0.88"
          />
          ${n <= 12 && units > 0 ? `<text x="${cx.toFixed(1)}" y="${Math.max(padT - 4, y - 6).toFixed(1)}" text-anchor="middle" class="analytics-bar-val">${units}</text>` : ''}
        `);

        const yAov = padT + plotH - (aov / maxLine) * plotH;
        linePts.push({ x: cx, y: yAov, val: aov });
      } else {
        // Stacked Manchester (navy) + Hermon (crimson) + Other (slate)
        let curY = padT + plotH;
        const segments = [
          { val: man, color: '#1e3a5f' },
          { val: her, color: '#c8102e' },
          { val: oth, color: '#94a3b8' }
        ];
        segments.forEach((seg) => {
          if (seg.val <= 0) return;
          const sh = Math.max(2, (seg.val / maxBar) * plotH);
          curY -= sh;
          barsHtml.push(`
            <rect x="${(cx - barW / 2).toFixed(1)}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${sh.toFixed(1)}" rx="2" fill="${seg.color}" />
          `);
        });
        const total = man + her + oth;
        if (n <= 12 && total > 0) {
          barsHtml.push(`<text x="${cx.toFixed(1)}" y="${Math.max(padT - 4, curY - 6).toFixed(1)}" text-anchor="middle" class="analytics-bar-val">${fmtAxisMoney(total)}</text>`);
        }
      }

      if (i % labelEvery === 0 || i === n - 1) {
        xLabels.push(`<text x="${cx.toFixed(1)}" y="${H - 14}" text-anchor="middle" class="analytics-axis-label">${escapeHtml(w.label)}</text>`);
      }

      hoverCols.push(`
        <rect
          class="weekly-hit-col"
          x="${(padL + slotW * i).toFixed(1)}"
          y="${padT}"
          width="${slotW.toFixed(1)}"
          height="${plotH}"
          fill="transparent"
          data-wk-start="${escapeHtml(w.weekStart)}"
          data-wk-end="${escapeHtml(w.weekEnd)}"
          data-wk-label="${escapeHtml(w.label)}"
          data-wk-rev="${rev.toFixed(2)}"
          data-wk-ord="${ord}"
          data-wk-units="${units}"
          data-wk-aov="${aov.toFixed(2)}"
          data-wk-man="${man.toFixed(2)}"
          data-wk-her="${her.toFixed(2)}"
          data-wk-top="${escapeHtml(w.topUnitType || '')}"
        />
      `);
    });

    let overlaysHtml = '';
    if (mode === 'revenue' && avgPts.length > 1) {
      const avgD = avgPts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      overlaysHtml += `<path d="${avgD}" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="5 4" />`;
    }
    if ((mode === 'revenue' || mode === 'units') && linePts.length > 0) {
      const lineColor = mode === 'revenue' ? '#1e3a5f' : '#c8102e';
      if (linePts.length > 1) {
        const lineD = linePts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        overlaysHtml += `<path d="${lineD}" fill="none" stroke="${lineColor}" stroke-width="2.4" stroke-linejoin="round" />`;
      }
      overlaysHtml += linePts
        .map(
          (p) =>
            `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#ffffff" stroke="${lineColor}" stroke-width="2.2" />`
        )
        .join('');
    }

    return `
      <div class="analytics-chart-stage" data-weekly-stage="1">
        <svg viewBox="0 0 ${W} ${H}" class="analytics-svg-chart analytics-svg-chart--tall" role="img" aria-label="Weekly rental performance chart">
          <defs>
            <linearGradient id="mer-wk-rev-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#c8102e" stop-opacity="0.94" />
              <stop offset="100%" stop-color="#991b1b" stop-opacity="0.72" />
            </linearGradient>
          </defs>
          ${gridHtml}
          ${barsHtml.join('')}
          ${overlaysHtml}
          ${xLabels.join('')}
          ${hoverCols.join('')}
        </svg>
        <div class="sankey-tooltip" data-weekly-tooltip="1" hidden></div>
      </div>
    `;
  }

  // =========================================================================
  // NEW: BRANCH UTILIZATION RING GAUGE SVG
  // =========================================================================
  function renderUtilRingSvg(pct, color) {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const r = 34;
    const circ = 2 * Math.PI * r;
    const dash = (clamped / 100) * circ;
    return `
      <svg viewBox="0 0 88 88" class="analytics-ring-svg" role="img" aria-label="${clamped.toFixed(1)}% utilization">
        <circle cx="44" cy="44" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="9" />
        <circle
          cx="44"
          cy="44"
          r="${r}"
          fill="none"
          stroke="${color}"
          stroke-width="9"
          stroke-linecap="round"
          stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}"
          transform="rotate(-90 44 44)"
        />
        <text x="44" y="48" text-anchor="middle" class="analytics-ring-val">${clamped.toFixed(1)}%</text>
      </svg>
    `;
  }

  // =========================================================================
  // NEW: EZRENTOUT SANKEY CONFIG BUILDERS
  // =========================================================================
  function buildFleetUtilizationSankeyConfig(crmData) {
    const rawLinks =
      (crmData && crmData.fleetUtilizationSankey && crmData.fleetUtilizationSankey.links) || [];
    const branchColors = {
      'Manchester Yard': '#1e3a5f',
      'Hermon Yard': '#0f766e',
      'Other Yard': '#64748b'
    };
    const statusOrder = { 'On Rent': 0, 'Available': 1, 'Maintenance': 2, 'Unavailable': 3, 'Sold': 4 };

    const nodesMap = new Map();
    const ensure = (id, label) => {
      if (nodesMap.has(id)) return;
      let col = 0;
      let color = '#475569';
      let sortOrder;
      let filterCategory = null;
      if (id.startsWith('br:')) {
        col = 0;
        color = branchColors[label] || '#1e3a5f';
      } else if (id.startsWith('seg:')) {
        col = 1;
        color = SEGMENT_COLORS[label] || '#475569';
      } else if (id.startsWith('ut:')) {
        col = 2;
        color = label === 'Other Unit Types' ? '#64748b' : SEGMENT_COLORS[getEquipmentSegment(label)] || '#1e3a5f';
        if (label !== 'Other Unit Types') filterCategory = label;
      } else {
        col = 3;
        color = STATUS_COLORS[label] || '#64748b';
        sortOrder = statusOrder[label] ?? 9;
      }
      nodesMap.set(id, {
        id,
        label,
        col,
        color,
        filterCategory,
        ...(sortOrder !== undefined ? { sortOrder } : {})
      });
    };

    const links = rawLinks.map((l) => {
      ensure(l.source, l.sourceLabel || l.source.split(':').slice(1).join(':'));
      ensure(l.target, l.targetLabel || l.target.split(':').slice(1).join(':'));
      return { source: l.source, target: l.target, value: l.value };
    });

    return {
      id: 'ezr-fleet-util',
      columns: ['Branch Yard', 'Fleet Segment', 'Unit Type', 'Live EZRentOut Status'],
      nodes: Array.from(nodesMap.values()),
      links,
      valueType: 'count',
      unitSingular: 'asset',
      unitPlural: 'assets',
      width: 1040,
      height: 470
    };
  }

  function buildUnitTypeRevenueSankeyConfig(crmData, metric) {
    const isRev = metric !== 'orders';
    const rawLinks =
      (crmData &&
        crmData.unitTypeSankey &&
        (isRev ? crmData.unitTypeSankey.revenueLinks : crmData.unitTypeSankey.rentalLinks)) ||
      [];

    // Collapse long tail beyond top 10 unit types so Sankey remains ultra-legible
    const utTotals = new Map();
    for (const l of rawLinks) {
      if (l.target && l.target.startsWith('ut:')) {
        const lbl = l.targetLabel || l.target.slice(3);
        utTotals.set(lbl, (utTotals.get(lbl) || 0) + (Number(l.value) || 0));
      }
    }
    const topUts = new Set(
      Array.from(utTotals.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([k]) => k)
    );

    const aggLinks = new Map();
    const nodesMap = new Map();
    const ensure = (id, label) => {
      if (nodesMap.has(id)) return;
      let col = 0;
      let color = '#475569';
      let filterCategory = null;
      if (id.startsWith('seg:')) {
        col = 0;
        color = SEGMENT_COLORS[label] || '#1e3a5f';
      } else if (id.startsWith('ut:')) {
        col = 1;
        color = label === 'Other Unit Types' ? '#64748b' : SEGMENT_COLORS[getEquipmentSegment(label)] || '#c8102e';
        if (label !== 'Other Unit Types') filterCategory = label;
      } else {
        col = 2;
        color = ORDER_STATUS_COLORS[label] || '#64748b';
      }
      nodesMap.set(id, { id, label, col, color, filterCategory });
    };

    for (const l of rawLinks) {
      let srcId = l.source;
      let srcLbl = l.sourceLabel || srcId.split(':').slice(1).join(':');
      let tgtId = l.target;
      let tgtLbl = l.targetLabel || tgtId.split(':').slice(1).join(':');

      if (srcId.startsWith('ut:') && !topUts.has(srcLbl)) {
        srcLbl = 'Other Unit Types';
        srcId = 'ut:Other Unit Types';
      }
      if (tgtId.startsWith('ut:') && !topUts.has(tgtLbl)) {
        tgtLbl = 'Other Unit Types';
        tgtId = 'ut:Other Unit Types';
      }

      ensure(srcId, srcLbl);
      ensure(tgtId, tgtLbl);
      const k = `${srcId}|||${tgtId}`;
      aggLinks.set(k, (aggLinks.get(k) || 0) + (Number(l.value) || 0));
    }

    const links = Array.from(aggLinks.entries()).map(([k, value]) => {
      const [source, target] = k.split('|||');
      return { source, target, value };
    });

    return {
      id: 'ezr-unit-revenue',
      columns: ['Fleet Segment', 'Unit Type', 'Order Status'],
      nodes: Array.from(nodesMap.values()),
      links,
      valueType: isRev ? 'currency' : 'count',
      unitSingular: 'rental',
      unitPlural: 'rentals',
      width: 1040,
      height: 460
    };
  }

  function buildEzrRevenueSankeyConfig(crmAnalytics, metric, usePreview) {
    const isRev = metric !== 'orders';
    const rawLinks =
      !usePreview && crmAnalytics && crmAnalytics.revenueSankey
        ? (isRev ? crmAnalytics.revenueSankey.revenueLinks : crmAnalytics.revenueSankey.orderLinks) || []
        : [];

    const sourceLinks = usePreview
      ? [
          { source: 'seg:B2B Contractors', target: 'tier:VIP', sourceLabel: 'B2B Contractors', targetLabel: 'VIP', value: isRev ? 118500 : 48 },
          { source: 'seg:B2B Contractors', target: 'tier:Repeat', sourceLabel: 'B2B Contractors', targetLabel: 'Repeat', value: isRev ? 64200 : 42 },
          { source: 'seg:B2B Contractors', target: 'tier:Active', sourceLabel: 'B2B Contractors', targetLabel: 'Active', value: isRev ? 28900 : 24 },
          { source: 'seg:Individual Renters', target: 'tier:Repeat', sourceLabel: 'Individual Renters', targetLabel: 'Repeat', value: isRev ? 16800 : 21 },
          { source: 'seg:Individual Renters', target: 'tier:Active', sourceLabel: 'Individual Renters', targetLabel: 'Active', value: isRev ? 24500 : 36 },
          { source: 'tier:VIP', target: 'ord:Completed', sourceLabel: 'VIP', targetLabel: 'Completed', value: isRev ? 78000 : 32 },
          { source: 'tier:VIP', target: 'ord:Rented Out', sourceLabel: 'VIP', targetLabel: 'Rented Out', value: isRev ? 40500 : 16 },
          { source: 'tier:Repeat', target: 'ord:Completed', sourceLabel: 'Repeat', targetLabel: 'Completed', value: isRev ? 52000 : 41 },
          { source: 'tier:Repeat', target: 'ord:Rented Out', sourceLabel: 'Repeat', targetLabel: 'Rented Out', value: isRev ? 29000 : 22 },
          { source: 'tier:Active', target: 'ord:Completed', sourceLabel: 'Active', targetLabel: 'Completed', value: isRev ? 34400 : 38 },
          { source: 'tier:Active', target: 'ord:Rented Out', sourceLabel: 'Active', targetLabel: 'Rented Out', value: isRev ? 19000 : 22 }
        ]
      : rawLinks;

    const segColors = { 'B2B Contractors': '#1e3a5f', 'Individual Renters': '#0f766e' };
    const tierColors = {
      VIP: '#d97706',
      Repeat: '#15803d',
      Active: '#2563eb',
      'At-Risk': '#ea580c',
      Dormant: '#dc2626',
      Prospect: '#64748b'
    };
    const tierOrder = { VIP: 0, Repeat: 1, Active: 2, 'At-Risk': 3, Dormant: 4, Prospect: 5 };

    const nodesMap = new Map();
    const ensure = (id, label) => {
      if (nodesMap.has(id)) return;
      let col = 0;
      let color = '#475569';
      let sortOrder;
      if (id.startsWith('seg:')) {
        col = 0;
        color = segColors[label] || '#1e3a5f';
      } else if (id.startsWith('tier:')) {
        col = 1;
        color = tierColors[label] || '#475569';
        sortOrder = tierOrder[label] ?? 9;
      } else {
        col = 2;
        color = ORDER_STATUS_COLORS[label] || '#64748b';
      }
      nodesMap.set(id, { id, label, col, color, ...(sortOrder !== undefined ? { sortOrder } : {}) });
    };

    const links = sourceLinks.map((l) => {
      ensure(l.source, l.sourceLabel || l.source.split(':').slice(1).join(':'));
      ensure(l.target, l.targetLabel || l.target.split(':').slice(1).join(':'));
      return { source: l.source, target: l.target, value: l.value };
    });

    return {
      id: 'ezr-customer-revenue',
      columns: ['Customer Segment', 'Retention Tier', 'EZRentOut Order Status'],
      nodes: Array.from(nodesMap.values()),
      links,
      valueType: isRev ? 'currency' : 'count',
      unitSingular: 'order',
      unitPlural: 'orders',
      width: 1040,
      height: 410
    };
  }

  // =========================================================================
  // WEBSITE & CATALOG SANKEY BUILDERS
  // =========================================================================
  function buildFleetSankeyConfig(equipment, weightMode, rightDimension, normalizeUnitStatus) {
    const getWeight = (u) => {
      if (weightMode === 'daily') return Math.max(0, Number(u.daily_rate) || 0);
      if (weightMode === 'monthly') return Math.max(0, Number(u.monthly_rate) || (Number(u.daily_rate) || 0) * 12);
      return 1;
    };

    const catTotals = new Map();
    for (const u of equipment) {
      const w = getWeight(u);
      if (w <= 0) continue;
      const cat = u.category || 'Miscellaneous Items';
      catTotals.set(cat, (catTotals.get(cat) || 0) + w);
    }

    const topCats = new Set(
      Array.from(catTotals.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([k]) => k)
    );

    let topMakes = new Set();
    if (rightDimension === 'make') {
      const makeTotals = new Map();
      for (const u of equipment) {
        const w = getWeight(u);
        if (w <= 0) continue;
        const m = (u.make || 'Other').trim() || 'Other';
        makeTotals.set(m, (makeTotals.get(m) || 0) + w);
      }
      topMakes = new Set(
        Array.from(makeTotals.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([k]) => k)
      );
    }

    const nodesMap = new Map();
    const linkMap = new Map();
    const addNode = (id, label, col, color, extra = {}) => {
      if (!nodesMap.has(id)) nodesMap.set(id, { id, label, col, color, ...extra });
    };
    const addLink = (source, target, val) => {
      if (val <= 0) return;
      const key = `${source}|||${target}`;
      linkMap.set(key, (linkMap.get(key) || 0) + val);
    };

    const makeColorIndex = new Map();
    let makeColorSeq = 0;

    for (const u of equipment) {
      const w = getWeight(u);
      if (w <= 0) continue;
      const rawCat = u.category || 'Miscellaneous Items';
      const seg = getEquipmentSegment(rawCat);
      const segColor = SEGMENT_COLORS[seg] || '#475569';
      const catLabel = topCats.has(rawCat) ? rawCat : 'Other Categories';
      const catFilter = topCats.has(rawCat) ? rawCat : null;

      let rightLabel = '';
      let rightColor = '#475569';
      let rightOrder;

      if (rightDimension === 'status') {
        rightLabel = normalizeUnitStatus(u.status);
        rightColor = STATUS_COLORS[rightLabel] || '#64748b';
      } else if (rightDimension === 'make') {
        const m = (u.make || 'Other').trim() || 'Other';
        rightLabel = topMakes.has(m) ? m : 'Other Manufacturers';
        if (rightLabel === 'Other Manufacturers') {
          rightColor = '#64748b';
        } else {
          if (!makeColorIndex.has(rightLabel)) {
            makeColorIndex.set(rightLabel, PALETTE[makeColorSeq % PALETTE.length]);
            makeColorSeq += 1;
          }
          rightColor = makeColorIndex.get(rightLabel);
        }
      } else {
        rightLabel = getRateTier(u.daily_rate);
        rightColor = TIER_COLORS[rightLabel] || '#64748b';
        const orderMap = {
          '$500+ / day': 0,
          '$250–$499 / day': 1,
          '$100–$249 / day': 2,
          'Under $100 / day': 3,
          'Call for Rate': 4
        };
        rightOrder = orderMap[rightLabel];
      }

      const segId = `seg:${seg}`;
      const catId = `cat:${catLabel}`;
      const rightId = `rhs:${rightLabel}`;

      addNode(segId, seg, 0, segColor);
      addNode(catId, catLabel, 1, catLabel === 'Other Categories' ? '#64748b' : segColor, { filterCategory: catFilter });
      addNode(rightId, rightLabel, 2, rightColor, rightOrder !== undefined ? { sortOrder: rightOrder } : {});

      addLink(segId, catId, w);
      addLink(catId, rightId, w);
    }

    const links = Array.from(linkMap.entries()).map(([k, value]) => {
      const [source, target] = k.split('|||');
      return { source, target, value };
    });

    const rightTitle =
      rightDimension === 'status'
        ? 'Catalog Status'
        : rightDimension === 'make'
          ? 'Top Manufacturers (OEM)'
          : 'Daily Rate Tier';

    return {
      id: 'fleet-architecture',
      columns: ['Fleet Segment', 'Equipment Category', rightTitle],
      nodes: Array.from(nodesMap.values()),
      links,
      valueType: weightMode === 'units' ? 'count' : 'currency',
      unitSingular: 'unit',
      unitPlural: 'units',
      width: 1040,
      height: 450
    };
  }

  function buildJourneySankeyConfig(analyticsData, usePreview) {
    const rawLinks =
      !usePreview && analyticsData && analyticsData.journeySankey && analyticsData.journeySankey.links
        ? analyticsData.journeySankey.links
        : [];

    const sourceLinks = usePreview
      ? [
          { source: 'src:Google Organic', target: 'land:Homepage', sourceLabel: 'Google Organic', targetLabel: 'Homepage', value: 118 },
          { source: 'src:Google Organic', target: 'land:Inventory Catalog', sourceLabel: 'Google Organic', targetLabel: 'Inventory Catalog', value: 64 },
          { source: 'src:Google Paid', target: 'land:Inventory Catalog', sourceLabel: 'Google Paid', targetLabel: 'Inventory Catalog', value: 58 },
          { source: 'src:Meta/FB Paid', target: 'land:Inventory Catalog', sourceLabel: 'Meta/FB Paid', targetLabel: 'Inventory Catalog', value: 52 },
          { source: 'src:Meta/FB Paid', target: 'land:Homepage', sourceLabel: 'Meta/FB Paid', targetLabel: 'Homepage', value: 26 },
          { source: 'src:Meta/FB Organic', target: 'land:Homepage', sourceLabel: 'Meta/FB Organic', targetLabel: 'Homepage', value: 38 },
          { source: 'src:Direct', target: 'land:Homepage', sourceLabel: 'Direct', targetLabel: 'Homepage', value: 74 },
          { source: 'src:Direct', target: 'land:Price Sheet', sourceLabel: 'Direct', targetLabel: 'Price Sheet', value: 42 },
          { source: 'src:Website Referral', target: 'land:Homepage', sourceLabel: 'Website Referral', targetLabel: 'Homepage', value: 28 },
          { source: 'src:SR1 Companies', target: 'land:Homepage', sourceLabel: 'SR1 Companies', targetLabel: 'Homepage', value: 22 },

          { source: 'land:Homepage', target: 'focus:Excavators', sourceLabel: 'Homepage', targetLabel: 'Excavators', value: 108 },
          { source: 'land:Homepage', target: 'focus:Mini Skid Steers', sourceLabel: 'Homepage', targetLabel: 'Mini Skid Steers', value: 76 },
          { source: 'land:Homepage', target: 'focus:Compact Track Loaders', sourceLabel: 'Homepage', targetLabel: 'Compact Track Loaders', value: 64 },
          { source: 'land:Homepage', target: 'focus:Trailers', sourceLabel: 'Homepage', targetLabel: 'Trailers', value: 58 },
          { source: 'land:Inventory Catalog', target: 'focus:Excavators', sourceLabel: 'Inventory Catalog', targetLabel: 'Excavators', value: 74 },
          { source: 'land:Inventory Catalog', target: 'focus:Mini Skid Steers', sourceLabel: 'Inventory Catalog', targetLabel: 'Mini Skid Steers', value: 56 },
          { source: 'land:Inventory Catalog', target: 'focus:Boom Lifts (Self Propelled)', sourceLabel: 'Inventory Catalog', targetLabel: 'Boom Lifts (Self Propelled)', value: 44 },
          { source: 'land:Price Sheet', target: 'focus:General Browse', sourceLabel: 'Price Sheet', targetLabel: 'General Browse', value: 42 },

          { source: 'focus:Excavators', target: 'out:Lead Submitted', sourceLabel: 'Excavators', targetLabel: 'Lead Submitted', value: 48 },
          { source: 'focus:Excavators', target: 'out:Phone Call Click', sourceLabel: 'Excavators', targetLabel: 'Phone Call Click', value: 62 },
          { source: 'focus:Excavators', target: 'out:Unit Deep Dive', sourceLabel: 'Excavators', targetLabel: 'Unit Deep Dive', value: 72 },
          { source: 'focus:Mini Skid Steers', target: 'out:Lead Submitted', sourceLabel: 'Mini Skid Steers', targetLabel: 'Lead Submitted', value: 34 },
          { source: 'focus:Mini Skid Steers', target: 'out:Phone Call Click', sourceLabel: 'Mini Skid Steers', targetLabel: 'Phone Call Click', value: 44 },
          { source: 'focus:Mini Skid Steers', target: 'out:Unit Deep Dive', sourceLabel: 'Mini Skid Steers', targetLabel: 'Unit Deep Dive', value: 54 },
          { source: 'focus:Compact Track Loaders', target: 'out:Phone Call Click', sourceLabel: 'Compact Track Loaders', targetLabel: 'Phone Call Click', value: 28 },
          { source: 'focus:Compact Track Loaders', target: 'out:Unit Deep Dive', sourceLabel: 'Compact Track Loaders', targetLabel: 'Unit Deep Dive', value: 36 },
          { source: 'focus:Trailers', target: 'out:Phone Call Click', sourceLabel: 'Trailers', targetLabel: 'Phone Call Click', value: 24 },
          { source: 'focus:Trailers', target: 'out:Unit Deep Dive', sourceLabel: 'Trailers', targetLabel: 'Unit Deep Dive', value: 34 },
          { source: 'focus:Boom Lifts (Self Propelled)', target: 'out:Lead Submitted', sourceLabel: 'Boom Lifts (Self Propelled)', targetLabel: 'Lead Submitted', value: 18 },
          { source: 'focus:Boom Lifts (Self Propelled)', target: 'out:Unit Deep Dive', sourceLabel: 'Boom Lifts (Self Propelled)', targetLabel: 'Unit Deep Dive', value: 26 },
          { source: 'focus:General Browse', target: 'out:Price Sheet PDF', sourceLabel: 'General Browse', targetLabel: 'Price Sheet PDF', value: 42 }
        ]
      : rawLinks;

    const outColors = {
      'Lead Submitted': '#15803d',
      'Phone Call Click': '#c8102e',
      'Availability Form': '#d97706',
      'Price Sheet PDF': '#2563eb',
      'Unit Deep Dive': '#0f766e',
      'Catalog Browse': '#64748b'
    };

    const nodesMap = new Map();
    const ensureNode = (id, label) => {
      if (nodesMap.has(id)) return;
      let col = 0;
      let color = '#475569';
      let filterCategory = null;
      if (id.startsWith('src:')) {
        col = 0;
        color = TRAFFIC_SOURCE_COLORS[label] || '#475569';
      } else if (id.startsWith('land:')) {
        col = 1;
        color = '#1e3a5f';
      } else if (id.startsWith('focus:')) {
        col = 2;
        if (label === 'General Browse' || label === 'Other Equipment') {
          color = '#64748b';
        } else {
          color = SEGMENT_COLORS[getEquipmentSegment(label)] || '#d97706';
          filterCategory = label;
        }
      } else {
        col = 3;
        color = outColors[label] || '#64748b';
      }
      nodesMap.set(id, { id, label, col, color, filterCategory });
    };

    const links = sourceLinks.map((l) => {
      ensureNode(l.source, l.sourceLabel || l.source.split(':').slice(1).join(':'));
      ensureNode(l.target, l.targetLabel || l.target.split(':').slice(1).join(':'));
      return { source: l.source, target: l.target, value: l.value };
    });

    return {
      id: 'visitor-journey',
      columns: ['Traffic Source', 'Entry / Discovery', 'Equipment Interest', 'Session Outcome'],
      nodes: Array.from(nodesMap.values()),
      links,
      valueType: 'count',
      unitSingular: 'session',
      unitPlural: 'sessions',
      width: 1040,
      height: 455
    };
  }

  function buildSourceAttributionSankeyConfig(analyticsData, usePreview) {
    const rawLinks =
      !usePreview && analyticsData && analyticsData.sourceDetailSankey && analyticsData.sourceDetailSankey.links
        ? analyticsData.sourceDetailSankey.links
        : [];

    const sourceLinks = usePreview
      ? [
          { source: 'grp:Organic Search', target: 'src:Google Organic', sourceLabel: 'Organic Search', targetLabel: 'Google Organic', value: 182 },
          { source: 'grp:Paid Ads', target: 'src:Meta/FB Paid', sourceLabel: 'Paid Ads', targetLabel: 'Meta/FB Paid', value: 78 },
          { source: 'grp:Paid Ads', target: 'src:Google Paid', sourceLabel: 'Paid Ads', targetLabel: 'Google Paid', value: 58 },
          { source: 'grp:Direct Entry', target: 'src:Direct', sourceLabel: 'Direct Entry', targetLabel: 'Direct', value: 116 },
          { source: 'grp:Organic Social', target: 'src:Meta/FB Organic', sourceLabel: 'Organic Social', targetLabel: 'Meta/FB Organic', value: 38 },
          { source: 'grp:Referrals', target: 'src:Website Referral', sourceLabel: 'Referrals', targetLabel: 'Website Referral', value: 28 },
          { source: 'grp:Referrals', target: 'src:SR1 Companies', sourceLabel: 'Referrals', targetLabel: 'SR1 Companies', value: 22 },

          { source: 'src:Google Organic', target: 'sub:google.com', sourceLabel: 'Google Organic', targetLabel: 'google.com', value: 182 },
          { source: 'src:Meta/FB Paid', target: 'sub:Camp: spring_excavators', sourceLabel: 'Meta/FB Paid', targetLabel: 'Camp: spring_excavators', value: 48 },
          { source: 'src:Meta/FB Paid', target: 'sub:Camp: mini_skid_promo', sourceLabel: 'Meta/FB Paid', targetLabel: 'Camp: mini_skid_promo', value: 30 },
          { source: 'src:Google Paid', target: 'sub:Camp: maine_rental_cpc', sourceLabel: 'Google Paid', targetLabel: 'Camp: maine_rental_cpc', value: 58 },
          { source: 'src:Direct', target: 'sub:Direct URL / Bookmark', sourceLabel: 'Direct', targetLabel: 'Direct URL / Bookmark', value: 116 },
          { source: 'src:Meta/FB Organic', target: 'sub:m.facebook.com', sourceLabel: 'Meta/FB Organic', targetLabel: 'm.facebook.com', value: 38 },
          { source: 'src:Website Referral', target: 'sub:yelp.com', sourceLabel: 'Website Referral', targetLabel: 'yelp.com', value: 28 },
          { source: 'src:SR1 Companies', target: 'sub:sr1companies.com', sourceLabel: 'SR1 Companies', targetLabel: 'sr1companies.com', value: 22 },

          { source: 'sub:google.com', target: 'out:Phone Call Click', sourceLabel: 'google.com', targetLabel: 'Phone Call Click', value: 56 },
          { source: 'sub:google.com', target: 'out:Lead Submitted', sourceLabel: 'google.com', targetLabel: 'Lead Submitted', value: 34 },
          { source: 'sub:google.com', target: 'out:Unit Deep Dive', sourceLabel: 'google.com', targetLabel: 'Unit Deep Dive', value: 92 },
          { source: 'sub:Camp: spring_excavators', target: 'out:Lead Submitted', sourceLabel: 'Camp: spring_excavators', targetLabel: 'Lead Submitted', value: 20 },
          { source: 'sub:Camp: spring_excavators', target: 'out:Phone Call Click', sourceLabel: 'Camp: spring_excavators', targetLabel: 'Phone Call Click', value: 14 },
          { source: 'sub:Camp: spring_excavators', target: 'out:Unit Deep Dive', sourceLabel: 'Camp: spring_excavators', targetLabel: 'Unit Deep Dive', value: 14 },
          { source: 'sub:Camp: mini_skid_promo', target: 'out:Lead Submitted', sourceLabel: 'Camp: mini_skid_promo', targetLabel: 'Lead Submitted', value: 12 },
          { source: 'sub:Camp: mini_skid_promo', target: 'out:Unit Deep Dive', sourceLabel: 'Camp: mini_skid_promo', targetLabel: 'Unit Deep Dive', value: 18 },
          { source: 'sub:Camp: maine_rental_cpc', target: 'out:Phone Call Click', sourceLabel: 'Camp: maine_rental_cpc', targetLabel: 'Phone Call Click', value: 24 },
          { source: 'sub:Camp: maine_rental_cpc', target: 'out:Lead Submitted', sourceLabel: 'Camp: maine_rental_cpc', targetLabel: 'Lead Submitted', value: 18 },
          { source: 'sub:Camp: maine_rental_cpc', target: 'out:Unit Deep Dive', sourceLabel: 'Camp: maine_rental_cpc', targetLabel: 'Unit Deep Dive', value: 16 },
          { source: 'sub:Direct URL / Bookmark', target: 'out:Price Sheet PDF', sourceLabel: 'Direct URL / Bookmark', targetLabel: 'Price Sheet PDF', value: 42 },
          { source: 'sub:Direct URL / Bookmark', target: 'out:Phone Call Click', sourceLabel: 'Direct URL / Bookmark', targetLabel: 'Phone Call Click', value: 36 },
          { source: 'sub:Direct URL / Bookmark', target: 'out:Unit Deep Dive', sourceLabel: 'Direct URL / Bookmark', targetLabel: 'Unit Deep Dive', value: 38 },
          { source: 'sub:m.facebook.com', target: 'out:Unit Deep Dive', sourceLabel: 'm.facebook.com', targetLabel: 'Unit Deep Dive', value: 24 },
          { source: 'sub:m.facebook.com', target: 'out:Phone Call Click', sourceLabel: 'm.facebook.com', targetLabel: 'Phone Call Click', value: 14 },
          { source: 'sub:yelp.com', target: 'out:Phone Call Click', sourceLabel: 'yelp.com', targetLabel: 'Phone Call Click', value: 14 },
          { source: 'sub:yelp.com', target: 'out:Lead Submitted', sourceLabel: 'yelp.com', targetLabel: 'Lead Submitted', value: 14 },
          { source: 'sub:sr1companies.com', target: 'out:Unit Deep Dive', sourceLabel: 'sr1companies.com', targetLabel: 'Unit Deep Dive', value: 12 },
          { source: 'sub:sr1companies.com', target: 'out:Lead Submitted', sourceLabel: 'sr1companies.com', targetLabel: 'Lead Submitted', value: 10 }
        ]
      : rawLinks;

    const outColors = {
      'Lead Submitted': '#15803d',
      'Phone Call Click': '#c8102e',
      'Availability Form': '#d97706',
      'Price Sheet PDF': '#2563eb',
      'Unit Deep Dive': '#0f766e',
      'Catalog Browse': '#64748b'
    };

    const nodesMap = new Map();
    const ensureNode = (id, label) => {
      if (nodesMap.has(id)) return;
      let col = 0;
      let color = '#475569';
      if (id.startsWith('grp:')) {
        col = 0;
        color = CHANNEL_GROUP_COLORS[label] || '#1e3a5f';
      } else if (id.startsWith('src:')) {
        col = 1;
        color = TRAFFIC_SOURCE_COLORS[label] || '#475569';
      } else if (id.startsWith('sub:')) {
        col = 2;
        color = label.startsWith('Camp:') ? '#c8102e' : label.includes('Direct') ? '#1e3a5f' : '#0f766e';
      } else {
        col = 3;
        color = outColors[label] || '#64748b';
      }
      nodesMap.set(id, { id, label, col, color });
    };

    const links = sourceLinks.map((l) => {
      ensureNode(l.source, l.sourceLabel || l.source.split(':').slice(1).join(':'));
      ensureNode(l.target, l.targetLabel || l.target.split(':').slice(1).join(':'));
      return { source: l.source, target: l.target, value: l.value };
    });

    return {
      id: 'traffic-attribution',
      columns: ['Channel Group', 'Traffic Source', 'Referring Domain / Campaign', 'Session Outcome'],
      nodes: Array.from(nodesMap.values()),
      links,
      valueType: 'count',
      unitSingular: 'session',
      unitPlural: 'sessions',
      width: 1040,
      height: 455
    };
  }

  function buildLeadPipelineSankeyConfig(leads, usePreview) {
    const items = usePreview
      ? [
          { referrer_source: 'Google Organic', lead_type: 'availability', location_preference: 'Manchester', status: 'Booked' },
          { referrer_source: 'Google Organic', lead_type: 'availability', location_preference: 'Manchester', status: 'Booked' },
          { referrer_source: 'Google Paid', lead_type: 'availability', location_preference: 'Manchester', status: 'Quoted' },
          { referrer_source: 'Meta/FB Paid', lead_type: 'availability', location_preference: 'Hermon', status: 'Booked' },
          { referrer_source: 'Meta/FB Paid', lead_type: 'reservation', location_preference: 'Manchester', status: 'Booked' },
          { referrer_source: 'Meta/FB Organic', lead_type: 'contact', location_preference: 'Hermon', status: 'Contacted' },
          { referrer_source: 'Direct', lead_type: 'reservation', location_preference: 'Hermon', status: 'Quoted' },
          { referrer_source: 'Website Referral', lead_type: 'contact', location_preference: 'Manchester', status: 'Contacted' },
          { referrer_source: 'SR1 Companies', lead_type: 'availability', location_preference: 'Hermon', status: 'New' }
        ]
      : leads || [];

    const typeLabels = {
      availability: 'Check Availability',
      reservation: 'Reservation Inquiry',
      contact: 'General Contact',
      quote: 'Quote Request',
      rental: 'Rental Inquiry',
      careers: 'Careers',
      privacy: 'Privacy Request'
    };
    const typeColors = {
      'Check Availability': '#c8102e',
      'Reservation Inquiry': '#1e3a5f',
      'General Contact': '#2563eb',
      'Quote Request': '#d97706',
      'Rental Inquiry': '#0f766e',
      'Careers': '#475569',
      'Privacy Request': '#64748b'
    };
    const stageColors = {
      'Booked': '#15803d',
      'Quoted': '#2563eb',
      'Contacted': '#d97706',
      'New': '#c8102e',
      'Archived': '#64748b'
    };
    const stageOrder = { 'Booked': 0, 'Quoted': 1, 'Contacted': 2, 'New': 3, 'Archived': 4 };

    const nodesMap = new Map();
    const linkMap = new Map();
    const addNode = (id, label, col, color, extra = {}) => {
      if (!nodesMap.has(id)) nodesMap.set(id, { id, label, col, color, ...extra });
    };
    const addLink = (s, t) => {
      const k = `${s}|||${t}`;
      linkMap.set(k, (linkMap.get(k) || 0) + 1);
    };

    for (const l of items) {
      const srcLabel = l.referrer_source || 'Direct';
      const tLabel = typeLabels[(l.lead_type || 'contact').toLowerCase()] || 'General Contact';
      const rawLoc = String(l.location_preference || 'Manchester');
      const branch = rawLoc.toLowerCase().includes('hermon') ? 'Hermon Branch' : 'Manchester Branch';
      const stage = l.status || 'New';

      const srcId = `src:${srcLabel}`;
      const tId = `lt:${tLabel}`;
      const bId = `br:${branch}`;
      const sId = `st:${stage}`;

      addNode(srcId, srcLabel, 0, TRAFFIC_SOURCE_COLORS[srcLabel] || '#1e3a5f');
      addNode(tId, tLabel, 1, typeColors[tLabel] || '#475569');
      addNode(bId, branch, 2, branch.startsWith('Hermon') ? '#0f766e' : '#1e3a5f');
      addNode(sId, stage, 3, stageColors[stage] || '#64748b', { sortOrder: stageOrder[stage] ?? 9 });

      addLink(srcId, tId);
      addLink(tId, bId);
      addLink(bId, sId);
    }

    const links = Array.from(linkMap.entries()).map(([k, value]) => {
      const [source, target] = k.split('|||');
      return { source, target, value };
    });

    return {
      id: 'lead-pipeline',
      columns: ['Traffic Source', 'Inquiry Type', 'Assigned Branch', 'Pipeline Stage'],
      nodes: Array.from(nodesMap.values()),
      links,
      valueType: 'count',
      unitSingular: 'lead',
      unitPlural: 'leads',
      width: 1040,
      height: 410
    };
  }

  function getSampleTrafficReportData() {
    return {
      trafficSources: [
        { source: 'Google Organic', channelGroup: 'Organic Search', sessions: 182, sharePct: 34.9, pageviews: 618, pagesPerSession: 3.4, unitViews: 146, phoneClicks: 56, priceSheetClicks: 18, leadSubmits: 34, highIntentSessions: 128, intentRatePct: 70.3, conversionRatePct: 49.5 },
        { source: 'Direct', channelGroup: 'Direct Entry', sessions: 116, sharePct: 22.2, pageviews: 336, pagesPerSession: 2.9, unitViews: 64, phoneClicks: 36, priceSheetClicks: 42, leadSubmits: 12, highIntentSessions: 78, intentRatePct: 67.2, conversionRatePct: 41.4 },
        { source: 'Meta/FB Paid', channelGroup: 'Paid Ads', sessions: 78, sharePct: 14.9, pageviews: 218, pagesPerSession: 2.8, unitViews: 58, phoneClicks: 18, priceSheetClicks: 9, leadSubmits: 32, highIntentSessions: 61, intentRatePct: 78.2, conversionRatePct: 64.1 },
        { source: 'Google Paid', channelGroup: 'Paid Ads', sessions: 58, sharePct: 11.1, pageviews: 192, pagesPerSession: 3.3, unitViews: 48, phoneClicks: 24, priceSheetClicks: 7, leadSubmits: 18, highIntentSessions: 48, intentRatePct: 82.8, conversionRatePct: 72.4 },
        { source: 'Meta/FB Organic', channelGroup: 'Organic Social', sessions: 38, sharePct: 7.3, pageviews: 98, pagesPerSession: 2.6, unitViews: 26, phoneClicks: 14, priceSheetClicks: 4, leadSubmits: 5, highIntentSessions: 24, intentRatePct: 63.2, conversionRatePct: 50.0 },
        { source: 'Website Referral', channelGroup: 'Referrals', sessions: 28, sharePct: 5.4, pageviews: 84, pagesPerSession: 3.0, unitViews: 21, phoneClicks: 14, priceSheetClicks: 3, leadSubmits: 14, highIntentSessions: 21, intentRatePct: 75.0, conversionRatePct: 50.0 },
        { source: 'SR1 Companies', channelGroup: 'Referrals', sessions: 22, sharePct: 4.2, pageviews: 74, pagesPerSession: 3.4, unitViews: 19, phoneClicks: 6, priceSheetClicks: 5, leadSubmits: 10, highIntentSessions: 17, intentRatePct: 77.3, conversionRatePct: 72.7 }
      ],
      topReferrerDomains: [
        { domain: 'google.com', source: 'Google Organic', sessions: 182, highIntentSessions: 128, phoneClicks: 56, leadSubmits: 34 },
        { domain: 'm.facebook.com', source: 'Meta/FB Organic', sessions: 38, highIntentSessions: 24, phoneClicks: 14, leadSubmits: 5 },
        { domain: 'yelp.com', source: 'Website Referral', sessions: 18, highIntentSessions: 14, phoneClicks: 10, leadSubmits: 9 },
        { domain: 'sr1companies.com', source: 'SR1 Companies', sessions: 22, highIntentSessions: 17, phoneClicks: 6, leadSubmits: 10 },
        { domain: 'mainebiz.biz', source: 'Website Referral', sessions: 10, highIntentSessions: 7, phoneClicks: 4, leadSubmits: 5 }
      ],
      topCampaigns: [
        { campaign: 'maine_rental_cpc', source: 'Google Paid', utmSource: 'google', utmMedium: 'cpc', sessions: 58, highIntentSessions: 48, phoneClicks: 24, leadSubmits: 18, conversionRatePct: 72.4 },
        { campaign: 'spring_excavators', source: 'Meta/FB Paid', utmSource: 'facebook', utmMedium: 'paid_social', sessions: 48, highIntentSessions: 38, phoneClicks: 14, leadSubmits: 20, conversionRatePct: 70.8 },
        { campaign: 'mini_skid_promo', source: 'Meta/FB Paid', utmSource: 'facebook', utmMedium: 'paid_social', sessions: 30, highIntentSessions: 23, phoneClicks: 4, leadSubmits: 12, conversionRatePct: 53.3 }
      ]
    };
  }

  function renderTrafficSourcesDonutAndBars(trafficSources, escapeHtml) {
    const list = Array.isArray(trafficSources) ? trafficSources : [];
    const total = list.reduce((s, r) => s + (Number(r.sessions) || 0), 0);
    if (!list.length || total <= 0) {
      return `<div class="analytics-empty-box">Traffic source breakdown populates automatically as visitors arrive from Google, Meta/Facebook, Direct entry, and referring websites.</div>`;
    }

    const radius = 58;
    const circ = 2 * Math.PI * radius;
    let offset = 0;
    const arcs = list
      .map((item) => {
        const color = TRAFFIC_SOURCE_COLORS[item.source] || '#64748b';
        const dash = (item.sessions / total) * circ;
        const arc = `
          <circle
            cx="78"
            cy="78"
            r="${radius}"
            fill="none"
            stroke="${color}"
            stroke-width="20"
            stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}"
            stroke-dashoffset="${(-offset).toFixed(2)}"
            transform="rotate(-90 78 78)"
          />
        `;
        offset += dash;
        return arc;
      })
      .join('');

    const maxSess = Math.max(1, ...list.map((r) => r.sessions));
    const barsHtml = list
      .map((item) => {
        const color = TRAFFIC_SOURCE_COLORS[item.source] || '#64748b';
        const pctWidth = Math.max(4, (item.sessions / maxSess) * 100);
        return `
          <div class="traffic-bar-row">
            <div class="traffic-bar-head">
              <span class="traffic-bar-label">
                <span class="analytics-ut-swatch" style="background:${color};"></span>
                <strong>${escapeHtml(item.source)}</strong>
                <small>${escapeHtml(item.channelGroup || '')}</small>
              </span>
              <span class="traffic-bar-nums">
                <strong>${item.sessions.toLocaleString('en-US')}</strong> sess · ${item.sharePct.toFixed(1)}%
                ${item.leadSubmits + item.phoneClicks > 0 ? ` · <span class="traffic-conv-chip">${item.leadSubmits} leads / ${item.phoneClicks} calls</span>` : ''}
              </span>
            </div>
            <div class="analytics-hbar-track">
              <div class="analytics-hbar-fill" style="width:${pctWidth.toFixed(1)}%;background:${color};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="traffic-mix-layout">
        <div class="traffic-donut-wrap">
          <svg viewBox="0 0 156 156" class="traffic-donut-svg" role="img" aria-label="Website traffic source mix">
            <circle cx="78" cy="78" r="${radius}" fill="none" stroke="#f1f5f9" stroke-width="20" />
            ${arcs}
            <text x="78" y="74" text-anchor="middle" class="analytics-donut-num">${total.toLocaleString('en-US')}</text>
            <text x="78" y="92" text-anchor="middle" class="analytics-donut-lbl">SESSIONS</text>
          </svg>
        </div>
        <div class="traffic-bars-list">${barsHtml}</div>
      </div>
    `;
  }

  function buildTaggedUtmUrl(presetKey, pathStr, campaignName) {
    const preset = UTM_PRESETS[presetKey] || UTM_PRESETS.meta_paid;
    const origin = (typeof window !== 'undefined' && window.location && window.location.origin) || 'https://merbuild.com';
    const cleanPath = String(pathStr || '/').startsWith('/') ? String(pathStr || '/') : '/' + String(pathStr || '');
    const url = new URL(cleanPath, origin);
    url.searchParams.set('utm_source', preset.utm_source);
    url.searchParams.set('utm_medium', preset.utm_medium);
    const camp = String(campaignName || preset.defaultCampaign || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60);
    if (camp) url.searchParams.set('utm_campaign', camp);
    return url.toString();
  }

  // =========================================================================
  // SUPPORTING SVG CHARTS (Daily Website Traffic, Rate Histogram, OEM Donut)
  // =========================================================================
  function renderTrafficTrendSvg(dailySeries, escapeHtml) {
    const series = Array.isArray(dailySeries) && dailySeries.length ? dailySeries : [];
    if (!series.length) {
      return `<div class="analytics-empty-box">Waiting for daily trend data…</div>`;
    }

    const W = 560;
    const H = 228;
    const padL = 38;
    const padR = 16;
    const padT = 18;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxVal = Math.max(4, ...series.map((d) => Math.max(d.pageviews || 0, d.actions || 0)));
    const stepX = series.length > 1 ? plotW / (series.length - 1) : plotW;
    const barW = Math.max(3, Math.min(14, (plotW / Math.max(1, series.length)) * 0.45));

    const points = series.map((d, i) => {
      const x = series.length === 1 ? padL + plotW / 2 : padL + i * stepX;
      const yPv = padT + plotH - ((d.pageviews || 0) / maxVal) * plotH;
      const yAct = padT + plotH - ((d.actions || 0) / maxVal) * plotH;
      return { ...d, x, yPv, yAct };
    });

    const lineD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.yPv.toFixed(1)}`).join(' ');
    const areaD = `${lineD} L ${points[points.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

    const ticks = [0, 0.33, 0.66, 1];
    const gridHtml = ticks
      .map((t) => {
        const y = padT + plotH - t * plotH;
        const val = Math.round(t * maxVal);
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="${t === 0 ? '0' : '3 3'}" />
          <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="analytics-axis-label">${val}</text>
        `;
      })
      .join('');

    const labelIdx = new Set([
      0,
      Math.floor((series.length - 1) * 0.25),
      Math.floor((series.length - 1) * 0.5),
      Math.floor((series.length - 1) * 0.75),
      series.length - 1
    ]);
    const xLabels = points
      .filter((_, i) => labelIdx.has(i))
      .map((p) => `<text x="${p.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" class="analytics-axis-label">${escapeHtml(p.date.slice(5))}</text>`)
      .join('');

    const barsHtml = points
      .map((p) => {
        const h = Math.max(0, padT + plotH - p.yAct);
        return `<rect x="${(p.x - barW / 2).toFixed(1)}" y="${p.yAct.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="#c8102e" opacity="0.82" />`;
      })
      .join('');

    const hoverCols = points
      .map((p) => {
        const hitW = Math.max(10, plotW / Math.max(1, series.length));
        return `
          <rect
            class="trend-hit-col"
            x="${(p.x - hitW / 2).toFixed(1)}"
            y="${padT}"
            width="${hitW.toFixed(1)}"
            height="${plotH}"
            fill="transparent"
            data-trend-date="${escapeHtml(p.date)}"
            data-trend-pv="${p.pageviews || 0}"
            data-trend-sess="${p.sessions || 0}"
            data-trend-act="${p.actions || 0}"
          />
        `;
      })
      .join('');

    return `
      <div class="analytics-chart-stage" data-trend-stage="1">
        <svg viewBox="0 0 ${W} ${H}" class="analytics-svg-chart" role="img" aria-label="Daily site traffic and high-intent actions">
          <defs>
            <linearGradient id="mer-trend-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#1e3a5f" stop-opacity="0.22" />
              <stop offset="100%" stop-color="#1e3a5f" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          ${gridHtml}
          <path d="${areaD}" fill="url(#mer-trend-area)" />
          <path d="${lineD}" fill="none" stroke="#1e3a5f" stroke-width="2.2" stroke-linejoin="round" />
          ${barsHtml}
          ${xLabels}
          ${hoverCols}
        </svg>
        <div class="sankey-tooltip" data-trend-tooltip="1" hidden></div>
      </div>
    `;
  }

  function renderRateHistogramSvg(equipment, escapeHtml) {
    const brackets = [
      { label: '< $100', test: (r) => r > 0 && r < 100, color: '#0f766e', count: 0 },
      { label: '$100–249', test: (r) => r >= 100 && r < 250, color: '#2563eb', count: 0 },
      { label: '$250–499', test: (r) => r >= 250 && r < 500, color: '#d97706', count: 0 },
      { label: '$500–749', test: (r) => r >= 500 && r < 750, color: '#c8102e', count: 0 },
      { label: '$750+', test: (r) => r >= 750, color: '#7f1d1d', count: 0 },
      { label: 'Call', test: (r) => !r || r <= 0, color: '#64748b', count: 0 }
    ];

    for (const u of equipment) {
      const r = Number(u.daily_rate) || 0;
      const b = brackets.find((br) => br.test(r));
      if (b) b.count += 1;
    }

    const W = 540;
    const H = 216;
    const padL = 34;
    const padR = 14;
    const padT = 22;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxCount = Math.max(1, ...brackets.map((b) => b.count));
    const slotW = plotW / brackets.length;
    const barW = Math.min(54, slotW * 0.62);

    const gridHtml = [0, 0.5, 1]
      .map((t) => {
        const y = padT + plotH - t * plotH;
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="${t === 0 ? '0' : '3 3'}" />
          <text x="${padL - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="analytics-axis-label">${Math.round(t * maxCount)}</text>
        `;
      })
      .join('');

    const barsHtml = brackets
      .map((b, i) => {
        const cx = padL + slotW * i + slotW / 2;
        const h = (b.count / maxCount) * plotH;
        const y = padT + plotH - h;
        const pct = equipment.length ? ((b.count / equipment.length) * 100).toFixed(0) : '0';
        return `
          <g>
            <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, h).toFixed(1)}" rx="4" fill="${b.color}" />
            <text x="${cx.toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" class="analytics-bar-val">${b.count} (${pct}%)</text>
            <text x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle" class="analytics-axis-label">${escapeHtml(b.label)}</text>
          </g>
        `;
      })
      .join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" class="analytics-svg-chart" role="img" aria-label="Daily rental rate distribution histogram">
        ${gridHtml}
        ${barsHtml}
      </svg>
    `;
  }

  function renderBrandDonutAndList(equipment, escapeHtml) {
    const map = new Map();
    for (const u of equipment) {
      const m = (u.make || 'Unknown').trim() || 'Unknown';
      const entry = map.get(m) || { make: m, count: 0, dailySum: 0, priced: 0 };
      entry.count += 1;
      const r = Number(u.daily_rate) || 0;
      if (r > 0) {
        entry.dailySum += r;
        entry.priced += 1;
      }
      map.set(m, entry);
    }

    const sorted = Array.from(map.values()).sort((a, b) => b.count - a.count);
    const top7 = sorted.slice(0, 7);
    const restCount = sorted.slice(7).reduce((a, b) => a + b.count, 0);
    const segments = [
      ...top7.map((item, idx) => ({
        label: item.make,
        count: item.count,
        avgDaily: item.priced ? item.dailySum / item.priced : 0,
        color: PALETTE[idx % PALETTE.length]
      })),
      ...(restCount > 0 ? [{ label: `Other (${sorted.length - 7} brands)`, count: restCount, avgDaily: 0, color: '#cbd5e1' }] : [])
    ];

    const total = equipment.length || 1;
    const radius = 62;
    const circ = 2 * Math.PI * radius;
    let offset = 0;

    const arcs = segments
      .map((s) => {
        const dash = (s.count / total) * circ;
        const arc = `
          <circle
            cx="84"
            cy="84"
            r="${radius}"
            fill="none"
            stroke="${s.color}"
            stroke-width="22"
            stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}"
            stroke-dashoffset="${(-offset).toFixed(2)}"
            transform="rotate(-90 84 84)"
          />
        `;
        offset += dash;
        return arc;
      })
      .join('');

    const legendRows = segments
      .map((s) => {
        const pct = ((s.count / total) * 100).toFixed(1);
        return `
          <div class="analytics-oem-row">
            <span class="analytics-oem-swatch" style="background:${s.color};"></span>
            <span class="analytics-oem-name" title="${escapeHtml(s.label)}">${escapeHtml(s.label)}</span>
            <span class="analytics-oem-meta">${s.avgDaily > 0 ? `$${Math.round(s.avgDaily)}/d` : '—'}</span>
            <strong class="analytics-oem-cnt">${s.count} <small>(${pct}%)</small></strong>
          </div>
        `;
      })
      .join('');

    return `
      <div class="analytics-oem-layout">
        <div class="analytics-donut-wrap">
          <svg viewBox="0 0 168 168" class="analytics-donut-svg" role="img" aria-label="Manufacturer fleet share">
            <circle cx="84" cy="84" r="${radius}" fill="none" stroke="#f1f5f9" stroke-width="22" />
            ${arcs}
            <text x="84" y="80" text-anchor="middle" class="analytics-donut-num">${sorted.length}</text>
            <text x="84" y="98" text-anchor="middle" class="analytics-donut-lbl">OEM BRANDS</text>
          </svg>
        </div>
        <div class="analytics-oem-list">${legendRows}</div>
      </div>
    `;
  }

  // =========================================================================
  // MAIN ANALYTICS TAB RENDERER (Redesigned around EZRentOut Live Data!)
  // =========================================================================
  function renderAnalyticsTab(ctx) {
    const {
      state,
      equipment,
      leads,
      categories,
      analyticsData,
      escapeHtml,
      normalizeUnitStatus,
      getCategoryTileImageInfo
    } = ctx;

    const range = state.adminAnalyticsRange || '30d';
    const weeklyWindow = state.adminWeeklyWindow || '12w';
    const weeklyChartMode = state.adminWeeklyChartMode || 'revenue';
    const unitTypeSort = state.adminUnitTypeSort || 'revenue';
    const unitTypeSeg = state.adminUnitTypeSegment || 'all';
    const unitTypeChartMetric = state.adminUnitTypeChartMetric || 'revenue';
    const ezrSankeyView = state.adminEzrSankeyView || 'fleet_util';
    const ezrMetric = state.adminEzrSankeyMetric || 'revenue';
    const secondarySankeyView = state.adminSecondarySankeyView || 'journey';
    const fleetWeight = state.adminSankeyWeight || 'units';
    const fleetRight = state.adminSankeyRight || 'tier';
    const demandSubTab = state.adminDemandSubTab || 'units';
    const usePreview = Boolean(state.adminAnalyticsPreview);
    const useEzrPreview = Boolean(state.adminEzrPreview);
    const syncProgress = state.adminCrmSyncProgress;

    // Live EZRentOut Operational Payload
    const crmData = (analyticsData && analyticsData.crm) || (state.adminCrm && state.adminCrm.analytics) || null;
    const crmSummary = (crmData && crmData.summary) || {
      totalAccounts: 0,
      totalOrders: 0,
      activeOrders: 0,
      completedOrders: 0,
      totalUnitRentals: 0,
      totalRevenue: 0,
      activeRevenue: 0,
      paidAmount: 0,
      openBalance: 0,
      avgOrderValue: 0,
      repeatRatePct: 0,
      atRiskOrDormant: 0,
      syncedAssets: 0,
      assetsOnRent: 0,
      assetsAvailable: 0,
      assetsMaintenance: 0,
      activeFleet: 0,
      liveUtilizationPct: 0,
      grossUtilizationPct: 0,
      weeksCovered: 0,
      earliestOrderDate: '',
      latestOrderDate: '',
      avgWeeklyRevenue: 0,
      avgWeeklyOrders: 0,
      avgWeeklyUnits: 0,
      wowRevenuePct: null,
      lastSyncAt: ''
    };

    const allWeeklyStats = (crmData && crmData.weeklyStats) || [];
    const visibleWeeks = filterWeeklySeries(allWeeklyStats, weeklyWindow);
    const allUnitTypes = (crmData && crmData.unitTypeStats) || [];
    const branchStats = (crmData && crmData.branchStats) || [];
    const repStats = (crmData && crmData.repStats) || [];
    const topMachines = (crmData && crmData.topMachines) || [];

    // Website Catalog Fallback Stats
    const totalUnits = equipment.length;
    const availUnits = equipment.filter((u) => normalizeUnitStatus(u.status) === 'Available').length;
    const onRentUnits = equipment.filter((u) => normalizeUnitStatus(u.status) === 'On Rent').length;
    const maintUnits = equipment.filter((u) => normalizeUnitStatus(u.status) === 'Maintenance').length;

    const dailyRates = equipment.map((u) => Number(u.daily_rate)).filter((n) => Number.isFinite(n) && n > 0);
    const weekendRates = equipment.map((u) => Number(u.weekend_rate)).filter((n) => Number.isFinite(n) && n > 0);
    const weeklyRates = equipment.map((u) => Number(u.weekly_rate)).filter((n) => Number.isFinite(n) && n > 0);
    const monthlyRates = equipment.map((u) => Number(u.monthly_rate)).filter((n) => Number.isFinite(n) && n > 0);
    const totalDailyCap = dailyRates.reduce((a, b) => a + b, 0);
    const avgDaily = dailyRates.length ? totalDailyCap / dailyRates.length : 0;
    const avgWeekend = weekendRates.length ? weekendRates.reduce((a, b) => a + b, 0) / weekendRates.length : 0;
    const avgWeekly = weeklyRates.length ? weeklyRates.reduce((a, b) => a + b, 0) / weeklyRates.length : 0;
    const avgMonthly = monthlyRates.length ? monthlyRates.reduce((a, b) => a + b, 0) / monthlyRates.length : 0;

    // Website Telemetry Summary
    const summary = (analyticsData && analyticsData.summary) || {
      totalEvents: 0,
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
      highIntentActions: 0
    };
    const totalLeads = leads.length;
    const bookedLeads = leads.filter((l) => l.status === 'Booked').length;
    const leadConvPct = totalLeads ? ((bookedLeads / totalLeads) * 100).toFixed(0) : '0';

    // Windowed Weekly Totals
    const winRevenue = visibleWeeks.reduce((s, w) => s + (Number(w.revenue) || 0), 0);
    const winOrders = visibleWeeks.reduce((s, w) => s + (Number(w.orders) || 0), 0);
    const winUnits = visibleWeeks.reduce((s, w) => s + (Number(w.unitsRented) || 0), 0);
    const winPaid = visibleWeeks.reduce((s, w) => s + (Number(w.paidAmount) || 0), 0);
    const winAvgRev = visibleWeeks.length ? winRevenue / visibleWeeks.length : 0;
    const winAvgOrders = visibleWeeks.length ? winOrders / visibleWeeks.length : 0;
    const winCollectionPct = winRevenue > 0 ? Math.min(100, Math.round((winPaid / winRevenue) * 100)) : 0;
    const peakWeek = visibleWeeks.reduce((best, w) => (!best || w.revenue > best.revenue ? w : best), null);

    // Top Revenue Unit Type for KPI #5
    const topRevUnitType =
      allUnitTypes.find((u) => u.totalRevenue > 0) ||
      [...allUnitTypes].sort((a, b) => b.utilizationPct - a.utilizationPct)[0] ||
      null;

    // Live Utilization Headline (uses 686 live EZRentOut assets when available!)
    const hasEzrAssets = crmSummary.syncedAssets > 0;
    const headlineUtilPct = hasEzrAssets
      ? crmSummary.liveUtilizationPct.toFixed(1)
      : (totalUnits ? ((onRentUnits / Math.max(1, totalUnits - maintUnits)) * 100).toFixed(1) : '0.0');
    const headlineOnRent = hasEzrAssets ? crmSummary.assetsOnRent : onRentUnits;
    const headlineAvail = hasEzrAssets ? crmSummary.assetsAvailable : availUnits;
    const headlineMaint = hasEzrAssets ? crmSummary.assetsMaintenance : maintUnits;
    const headlineTotalAssets = hasEzrAssets ? crmSummary.syncedAssets : totalUnits;

    // Notice banner if only <= 1 week of orders is synced (reminding user to run upgraded multi-page sync!)
    const showHistorySyncBanner = !syncProgress && crmSummary.syncedAssets > 0 && crmSummary.weeksCovered <= 1;

    // -----------------------------------------------------------------------
    // SECTION 2: UNIT TYPE PERFORMANCE CHART & SORTABLE TABLE
    // -----------------------------------------------------------------------
    const filteredUnitTypes = allUnitTypes.filter((u) => unitTypeSeg === 'all' || u.segment === unitTypeSeg);
    const sortedUnitTypes = [...filteredUnitTypes].sort((a, b) => {
      if (unitTypeSort === 'utilization') return b.utilizationPct - a.utilizationPct || b.onRent - a.onRent;
      if (unitTypeSort === 'fleet') return b.totalUnits - a.totalUnits || b.totalRevenue - a.totalRevenue;
      if (unitTypeSort === 'rev_per_unit') return b.revenuePerUnit - a.revenuePerUnit || b.totalRevenue - a.totalRevenue;
      if (unitTypeSort === 'rentals') return b.rentalCount - a.rentalCount || b.totalRevenue - a.totalRevenue;
      return b.totalRevenue - a.totalRevenue || b.utilizationPct - a.utilizationPct || b.totalUnits - a.totalUnits;
    });

    const chartUnitTypes = [...filteredUnitTypes]
      .sort((a, b) => {
        if (unitTypeChartMetric === 'utilization') return b.utilizationPct - a.utilizationPct || b.onRent - a.onRent;
        if (unitTypeChartMetric === 'rev_per_unit') return b.revenuePerUnit - a.revenuePerUnit;
        if (unitTypeChartMetric === 'rentals') return b.rentalCount - a.rentalCount;
        return b.totalRevenue - a.totalRevenue || b.utilizationPct - a.utilizationPct;
      })
      .slice(0, 12);

    const maxChartVal = Math.max(
      1,
      ...chartUnitTypes.map((u) => {
        if (unitTypeChartMetric === 'utilization') return 100;
        if (unitTypeChartMetric === 'rev_per_unit') return u.revenuePerUnit;
        if (unitTypeChartMetric === 'rentals') return u.rentalCount;
        return u.totalRevenue;
      })
    );

    const unitTypeBarsHtml = chartUnitTypes.length
      ? chartUnitTypes
          .map((u) => {
            const rawVal =
              unitTypeChartMetric === 'utilization'
                ? u.utilizationPct
                : unitTypeChartMetric === 'rev_per_unit'
                  ? u.revenuePerUnit
                  : unitTypeChartMetric === 'rentals'
                    ? u.rentalCount
                    : u.totalRevenue;
            const barPct = unitTypeChartMetric === 'utilization' ? Math.max(rawVal > 0 ? 3 : 0, rawVal) : Math.max(rawVal > 0 ? 3 : 0, (rawVal / maxChartVal) * 100);
            const barColor =
              unitTypeChartMetric === 'utilization'
                ? getUtilColor(u.utilizationPct)
                : SEGMENT_COLORS[u.segment] || '#c8102e';
            const rightText =
              unitTypeChartMetric === 'utilization'
                ? `<strong>${u.utilizationPct.toFixed(1)}%</strong> · ${u.onRent}/${u.activeFleet} on rent`
                : unitTypeChartMetric === 'rev_per_unit'
                  ? `<strong>${fmtCompactMoney(u.revenuePerUnit)}/unit</strong> · ${u.totalUnits} units`
                  : unitTypeChartMetric === 'rentals'
                    ? `<strong>${u.rentalCount} rentals</strong> · ${fmtCompactMoney(u.totalRevenue)}`
                    : `<strong>${fmtCompactMoney(u.totalRevenue)}</strong> · ${u.utilizationPct.toFixed(0)}% util`;

            return `
              <button type="button" class="analytics-hbar-row" data-jump-category="${escapeHtml(u.unitType)}" title="Open ${escapeHtml(u.unitType)} in Equipment & Rates">
                <div class="analytics-hbar-head">
                  <span class="analytics-hbar-name">
                    ${escapeHtml(u.unitType)}
                    <span class="analytics-ut-seg-dot" style="background:${SEGMENT_COLORS[u.segment] || '#475569'};" title="${escapeHtml(u.segment)}"></span>
                  </span>
                  <span class="analytics-hbar-val">${rightText}</span>
                </div>
                <div class="analytics-hbar-track">
                  <div class="analytics-hbar-fill" style="width:${barPct.toFixed(1)}%;background:${barColor};"></div>
                </div>
              </button>
            `;
          })
          .join('')
      : `<div class="analytics-empty-box">No unit types match this segment filter.</div>`;

    const totFleetFiltered = sortedUnitTypes.reduce((s, u) => s + u.totalUnits, 0);
    const totOnRentFiltered = sortedUnitTypes.reduce((s, u) => s + u.onRent, 0);
    const totAvailFiltered = sortedUnitTypes.reduce((s, u) => s + u.available, 0);
    const totMaintFiltered = sortedUnitTypes.reduce((s, u) => s + u.maintenance, 0);
    const totActiveFiltered = sortedUnitTypes.reduce((s, u) => s + u.activeFleet, 0);
    const totRevFiltered = sortedUnitTypes.reduce((s, u) => s + u.totalRevenue, 0);
    const totRentalsFiltered = sortedUnitTypes.reduce((s, u) => s + u.rentalCount, 0);
    const totUtilFiltered = totActiveFiltered > 0 ? ((totOnRentFiltered / totActiveFiltered) * 100).toFixed(1) : '0.0';

    const totManAvailFiltered = sortedUnitTypes.reduce((s, u) => s + (u.manchesterAvailable || 0), 0);
    const totHerAvailFiltered = sortedUnitTypes.reduce((s, u) => s + (u.hermonAvailable || 0), 0);

    const unitTypeTableRowsHtml = sortedUnitTypes.length
      ? sortedUnitTypes
          .map((u) => {
            const uColor = getUtilColor(u.utilizationPct);
            const segColor = SEGMENT_COLORS[u.segment] || '#475569';
            const mAvail = u.manchesterAvailable ?? Math.max(0, (u.manchesterUnits || 0) - (u.manchesterOnRent || 0));
            const hAvail = u.hermonAvailable ?? Math.max(0, (u.hermonUnits || 0) - (u.hermonOnRent || 0));
            return `
              <tr>
                <td>
                  <button type="button" class="analytics-table-link" data-jump-category="${escapeHtml(u.unitType)}">
                    <span class="analytics-ut-swatch" style="background:${segColor};"></span>
                    <span>
                      <strong>${escapeHtml(u.unitType)}</strong>
                      <small>${escapeHtml(u.segment)}</small>
                    </span>
                  </button>
                </td>
                <td class="num"><strong>${u.totalUnits}</strong></td>
                <td class="num">
                  <span class="analytics-status-trio">
                    <span class="trio-rent" title="On Rent">${u.onRent}</span> /
                    <span class="trio-avail" title="Available">${u.available}</span> /
                    <span class="trio-maint" title="Maintenance">${u.maintenance}</span>
                  </span>
                </td>
                <td class="num" style="white-space:nowrap;">
                  <span class="yard-mini-split" title="Units sitting Available at Manchester vs Hermon yard">
                    <span class="yard-mini-m">M: ${mAvail}</span>
                    <span class="yard-mini-h">H: ${hAvail}</span>
                  </span>
                </td>
                <td style="min-width:140px;">
                  <div class="analytics-util-cell">
                    <div class="analytics-util-track">
                      <div class="analytics-util-fill" style="width:${Math.min(100, u.utilizationPct).toFixed(1)}%;background:${uColor};"></div>
                    </div>
                    <strong style="color:${uColor};">${u.utilizationPct.toFixed(1)}%</strong>
                  </div>
                </td>
                <td class="num"><strong>${fmtCompactMoney(u.totalRevenue)}</strong></td>
                <td class="num">${u.rentalCount}</td>
                <td class="num">${u.totalUnits > 0 ? fmtCompactMoney(u.revenuePerUnit) : '—'}</td>
                <td class="num">${u.revenueSharePct.toFixed(1)}%</td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="9" style="text-align:center;color:#64748b;padding:24px;">No EZRentOut unit type data yet. Click Sync Latest from EZRentOut above.</td></tr>`;

    // -----------------------------------------------------------------------
    // SECTION 1B: WEEKLY BREAKDOWN TABLE ROWS (Newest First)
    // -----------------------------------------------------------------------
    const weeklyTableRowsHtml = [...visibleWeeks]
      .reverse()
      .map((w) => {
        const paidPct = w.revenue > 0 ? Math.min(100, Math.round((w.paidAmount / w.revenue) * 100)) : 0;
        return `
          <tr>
            <td><strong>${escapeHtml(w.label)}</strong> <small style="color:#64748b;">(${escapeHtml(w.weekStart.slice(5))} – ${escapeHtml(w.weekEnd.slice(5))})</small></td>
            <td class="num">${w.orders}</td>
            <td class="num">${w.unitsRented}</td>
            <td class="num"><strong>${fmtCompactMoney(w.revenue)}</strong></td>
            <td class="num">${fmtCompactMoney(w.avgOrderValue)}</td>
            <td class="num">${fmtCompactMoney(w.manchesterRevenue)}</td>
            <td class="num">${fmtCompactMoney(w.hermonRevenue)}</td>
            <td class="num"><span class="analytics-mini-pill">${paidPct}%</span></td>
            <td>${w.topUnitType ? escapeHtml(truncateLabel(w.topUnitType, 26)) : '<span style="color:#94a3b8;">—</span>'}</td>
          </tr>
        `;
      })
      .join('');

    // -----------------------------------------------------------------------
    // SECTION 3: INTERACTIVE SANKEY STUDIO
    // -----------------------------------------------------------------------
    let primarySankeyHtml = '';
    let primarySankeySvgId = 'ezr-fleet-util';
    let primarySankeyTitle = 'Live EZRentOut Fleet Utilization Flow';
    let primarySankeyDesc = `Traces all ${crmSummary.syncedAssets} live EZRentOut assets from Branch Yard → Fleet Segment → Unit Type → Live Status (On Rent / Available / Maintenance).`;

    if (ezrSankeyView === 'fleet_util') {
      primarySankeySvgId = 'ezr-fleet-util';
      const hasFleetLinks = Boolean(crmData && crmData.fleetUtilizationSankey && crmData.fleetUtilizationSankey.links && crmData.fleetUtilizationSankey.links.length);
      if (hasFleetLinks) {
        primarySankeyHtml = renderSankeySvg(buildFleetUtilizationSankeyConfig(crmData), escapeHtml);
      } else {
        primarySankeyHtml = `<div class="analytics-empty-box">Sync EZRentOut assets to view live multi-branch utilization flow.</div>`;
      }
    } else if (ezrSankeyView === 'unit_rev') {
      primarySankeySvgId = 'ezr-unit-revenue';
      primarySankeyTitle = 'Unit Type Rental Revenue & Volume Flow';
      primarySankeyDesc = 'Traces synced EZRentOut rental line items from Operational Segment → Unit Type → Order Status.';
      const hasUtLinks = Boolean(
        crmData &&
          crmData.unitTypeSankey &&
          ((crmData.unitTypeSankey.revenueLinks && crmData.unitTypeSankey.revenueLinks.length) ||
            (crmData.unitTypeSankey.rentalLinks && crmData.unitTypeSankey.rentalLinks.length))
      );
      if (hasUtLinks) {
        primarySankeyHtml = renderSankeySvg(buildUnitTypeRevenueSankeyConfig(crmData, ezrMetric), escapeHtml);
      } else {
        primarySankeyHtml = `<div class="analytics-empty-box">Sync EZRentOut rental orders to view per-unit-type revenue flows.</div>`;
      }
    } else {
      primarySankeySvgId = 'ezr-customer-revenue';
      primarySankeyTitle = 'Customer Revenue & Retention Flow';
      primarySankeyDesc = 'Traces synced EZRentOut orders from B2B Contractors vs. Individual Renters → Retention Tier → Order Status.';
      const ezrHasLiveOrders = Boolean(
        crmData &&
          crmData.revenueSankey &&
          ((crmData.revenueSankey.revenueLinks && crmData.revenueSankey.revenueLinks.length) ||
            (crmData.revenueSankey.orderLinks && crmData.revenueSankey.orderLinks.length))
      );
      if (ezrHasLiveOrders || useEzrPreview) {
        primarySankeyHtml = renderSankeySvg(buildEzrRevenueSankeyConfig(crmData, ezrMetric, !ezrHasLiveOrders && useEzrPreview), escapeHtml);
      } else {
        primarySankeyHtml = `<div class="analytics-empty-box">Sync EZRentOut orders to view customer revenue &amp; retention flows.</div>`;
      }
    }

    // Secondary Sankey (Traffic → Journey / Channel Attribution / Lead Pipeline / Catalog Capacity)
    let secondarySankeyHtml = '';
    let secondarySankeySvgId = 'visitor-journey';
    let secondarySankeyDesc =
      'Traces every website session from Traffic Source (Direct, Google, Meta/FB Paid & Organic, Referrals) → Entry Page → Equipment Interest → Outcome.';
    const hasLiveJourney = Boolean(analyticsData && analyticsData.journeySankey && analyticsData.journeySankey.sessions > 0);
    const hasLiveSourceDetail = Boolean(analyticsData && analyticsData.sourceDetailSankey && analyticsData.sourceDetailSankey.sessions > 0);
    const hasLiveLeads = leads.length > 0;

    if (secondarySankeyView === 'catalog') {
      secondarySankeySvgId = 'fleet-architecture';
      secondarySankeyDesc = 'Visualizes the published website catalog by Fleet Segment → Equipment Category → Daily Rate Tier, Status, or OEM Brand.';
      secondarySankeyHtml = renderSankeySvg(
        buildFleetSankeyConfig(equipment, fleetWeight, fleetRight, normalizeUnitStatus),
        escapeHtml
      );
    } else if (secondarySankeyView === 'leads') {
      secondarySankeySvgId = 'lead-pipeline';
      secondarySankeyDesc = 'Traces submitted leads from Traffic Source → Inquiry Type → Assigned Branch (Manchester / Hermon) → Pipeline Stage.';
      if (hasLiveLeads || usePreview) {
        secondarySankeyHtml = renderSankeySvg(buildLeadPipelineSankeyConfig(leads, usePreview || !hasLiveLeads), escapeHtml);
      } else {
        secondarySankeyHtml = `
          <div class="analytics-live-empty">
            <div class="analytics-live-empty-title">Traffic-Attributed Lead Pipeline Is Ready</div>
            <p class="analytics-live-empty-desc">Every incoming quote, availability check, and reservation records its traffic source and flows from Source → Inquiry Type → Branch → Booked.</p>
            <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" data-toggle-traffic-preview="1">Preview Multi-Channel Pipeline</button>
          </div>
        `;
      }
    } else if (secondarySankeyView === 'attribution') {
      secondarySankeySvgId = 'traffic-attribution';
      secondarySankeyDesc = 'Drills into marketing attribution from Channel Group (Paid Ads, Organic Search, Direct, Social, Referrals) → Traffic Source → Referring Domain or UTM Campaign → Outcome.';
      if (hasLiveSourceDetail || usePreview) {
        secondarySankeyHtml = renderSankeySvg(buildSourceAttributionSankeyConfig(analyticsData, usePreview || !hasLiveSourceDetail), escapeHtml);
      } else {
        secondarySankeyHtml = `
          <div class="analytics-live-empty">
            <div class="analytics-live-empty-title">Channel &amp; Campaign Attribution Is Active</div>
            <p class="analytics-live-empty-desc">Tracks Direct entry, Google Organic/Paid, Meta/FB Organic/Paid, referring domains, and UTM campaigns automatically.</p>
            <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" data-toggle-traffic-preview="1">Preview Multi-Channel Attribution</button>
          </div>
        `;
      }
    } else {
      secondarySankeySvgId = 'visitor-journey';
      if (hasLiveJourney || usePreview) {
        secondarySankeyHtml = renderSankeySvg(buildJourneySankeyConfig(analyticsData, usePreview || !hasLiveJourney), escapeHtml);
      } else {
        secondarySankeyHtml = `
          <div class="analytics-live-empty">
            <div class="analytics-live-empty-title">First-Party Visitor Telemetry Is Active</div>
            <p class="analytics-live-empty-desc">Every visit, traffic source, homepage category click, unit view, phone call tap, and price sheet click is logged automatically.</p>
            <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" data-toggle-traffic-preview="1">Preview Multi-Channel Journey</button>
          </div>
        `;
      }
    }

    // -----------------------------------------------------------------------
    // SECTION 4: BRANCHES, STAFF REPS & TOP REVENUE MACHINES
    // -----------------------------------------------------------------------
    const mainBranches = branchStats.filter((b) => b.branch === 'Manchester' || b.branch === 'Hermon');
    const displayBranches = mainBranches.length ? mainBranches : branchStats.slice(0, 2);
    const branchesHtml = displayBranches.length
      ? displayBranches
          .map((b) => {
            const ringColor = b.branch === 'Hermon' ? '#0f766e' : '#1e3a5f';
            return `
              <div class="analytics-branch-card">
                <div class="analytics-branch-top">
                  ${renderUtilRingSvg(b.utilizationPct, ringColor)}
                  <div class="analytics-branch-info">
                    <h4>${escapeHtml(b.branch)} Yard</h4>
                    <div class="analytics-branch-fleet">${b.onRent} On Rent · ${b.available} Avail · ${b.maintenance} Maint</div>
                    <div class="analytics-branch-sub">${b.totalUnits} Total Assets (${b.activeFleet} Active)</div>
                  </div>
                </div>
                <div class="analytics-branch-metrics">
                  <div><span>Synced Rev</span><strong>${fmtCompactMoney(b.revenue)}</strong></div>
                  <div><span>Orders</span><strong>${b.orders}</strong></div>
                  <div><span>Avg Order</span><strong>${fmtCompactMoney(b.avgOrderValue)}</strong></div>
                </div>
              </div>
            `;
          })
          .join('')
      : `<div class="analytics-empty-box">Branch breakdown populates after EZRentOut sync.</div>`;

    const maxRepRev = Math.max(1, ...repStats.map((r) => r.revenue));
    const repLeaderboardHtml = repStats.length
      ? repStats
          .slice(0, 8)
          .map((r, idx) => {
            const pct = Math.max(6, (r.revenue / maxRepRev) * 100);
            return `
              <div class="analytics-rep-row">
                <span class="analytics-demand-rank">${idx + 1}</span>
                <div class="analytics-rep-main">
                  <div class="analytics-rep-head">
                    <strong>${escapeHtml(r.rep)}</strong>
                    <span><strong>${fmtCompactMoney(r.revenue)}</strong> · ${r.orders} ord</span>
                  </div>
                  <div class="analytics-hbar-track">
                    <div class="analytics-hbar-fill" style="width:${pct.toFixed(1)}%;background:${idx === 0 ? '#c8102e' : '#1e3a5f'};"></div>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')
      : `<div class="analytics-demand-empty">Staff rep performance populates from synced EZRentOut orders.</div>`;

    const topMachinesHtml = topMachines.length
      ? topMachines
          .slice(0, 10)
          .map((m, idx) => {
            const stColor = STATUS_COLORS[m.mappedStatus] || '#64748b';
            return `
              <tr>
                <td class="num" style="color:#64748b;">${idx + 1}</td>
                <td>
                  <strong>${escapeHtml(truncateLabel(m.name, 42))}</strong>
                  <div style="font-size:11px;color:#64748b;">${escapeHtml(m.unitType)}${m.ain ? ` · #${escapeHtml(m.ain)}` : ''}</div>
                </td>
                <td><span class="analytics-status-dot" style="background:${stColor};"></span>${escapeHtml(m.mappedStatus)}</td>
                <td class="num">${m.rentalCount}×</td>
                <td class="num"><strong>${fmtCompactMoney(m.totalRevenue)}</strong></td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:20px;">Top revenue machines populate as EZRentOut rental orders sync.</td></tr>`;

    // -----------------------------------------------------------------------
    // SECTION 5: DEMAND SIGNALS & CATALOG HEALTH
    // -----------------------------------------------------------------------
    const pricedDailyCount = dailyRates.length;
    const pricedWeeklyCount = weeklyRates.length;
    const withPhotoCount = equipment.filter((u) => u.image_url && !String(u.image_url).includes('cta1.svg')).length;
    const withSpecsCount = equipment.filter((u) => (u.summary_specs || '').trim().length > 6 || (u.horsepower || '').trim().length > 0 || (u.weight || '').trim().length > 0).length;
    const customTilesCount = categories.filter((c) => getCategoryTileImageInfo(c).isCustom).length;

    const healthItems = [
      { label: 'Daily Rates Configured', have: pricedDailyCount, total: totalUnits, action: 'inventory', actionLabel: 'Rates' },
      { label: 'Weekly Rates Configured', have: pricedWeeklyCount, total: totalUnits, action: 'inventory', actionLabel: 'Rates' },
      { label: 'Equipment Photos Attached', have: withPhotoCount, total: totalUnits, action: 'inventory', actionLabel: 'Units' },
      { label: 'Technical Specs Populated', have: withSpecsCount, total: totalUnits, action: 'inventory', actionLabel: 'Specs' },
      { label: 'Custom Homepage Category Photos', have: customTilesCount, total: categories.length, action: 'tiles', actionLabel: 'Photos' }
    ];

    const healthHtml = healthItems
      .map((item) => {
        const pct = item.total ? Math.round((item.have / item.total) * 100) : 0;
        const barColor = pct >= 85 ? '#15803d' : pct >= 50 ? '#d97706' : '#c8102e';
        return `
          <div class="analytics-health-row">
            <div class="analytics-health-top">
              <span class="analytics-health-label">${escapeHtml(item.label)}</span>
              <span class="analytics-health-stat">
                <strong>${item.have} / ${item.total}</strong> (${pct}%)
                <button type="button" class="analytics-inline-link" data-jump-tab="${item.action}">${item.actionLabel} →</button>
              </span>
            </div>
            <div class="analytics-hbar-track">
              <div class="analytics-hbar-fill" style="width:${pct}%;background:${barColor};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const topUnits = (analyticsData && analyticsData.topUnits) || [];
    const topCatClicks = (analyticsData && analyticsData.topCategories) || [];
    const topSearches = (analyticsData && analyticsData.topSearches) || [];
    const referrers = (analyticsData && analyticsData.referrers) || [];
    const devices = (analyticsData && analyticsData.devices) || [];

    let demandListHtml = '';
    if (demandSubTab === 'units') {
      demandListHtml = topUnits.length
        ? topUnits
            .map(
              (u, i) => `
              <div class="analytics-demand-row">
                <span class="analytics-demand-rank">${i + 1}</span>
                <div class="analytics-demand-main">
                  <strong>${escapeHtml(u.title)}</strong>
                  <span>${escapeHtml(u.category)}</span>
                </div>
                <span class="analytics-demand-badge">${u.views} view${u.views === 1 ? '' : 's'}</span>
              </div>
            `
            )
            .join('')
        : `<div class="analytics-demand-empty">No unit detail views logged in this website window yet.</div>`;
    } else if (demandSubTab === 'categories') {
      demandListHtml = topCatClicks.length
        ? topCatClicks
            .map(
              (c, i) => `
              <div class="analytics-demand-row">
                <span class="analytics-demand-rank">${i + 1}</span>
                <div class="analytics-demand-main">
                  <strong>${escapeHtml(c.category)}</strong>
                  <span>Homepage tile clicks</span>
                </div>
                <span class="analytics-demand-badge">${c.clicks} click${c.clicks === 1 ? '' : 's'}</span>
              </div>
            `
            )
            .join('')
        : `<div class="analytics-demand-empty">No homepage category tile clicks logged in this window yet.</div>`;
    } else {
      demandListHtml = topSearches.length
        ? topSearches
            .map(
              (s, i) => `
              <div class="analytics-demand-row">
                <span class="analytics-demand-rank">${i + 1}</span>
                <div class="analytics-demand-main">
                  <strong>“${escapeHtml(s.query)}”</strong>
                  <span>Site search query</span>
                </div>
                <span class="analytics-demand-badge">${s.count}×</span>
              </div>
            `
            )
            .join('')
        : `<div class="analytics-demand-empty">No site searches logged in this window yet.</div>`;
    }

    const totalDevSessions = devices.reduce((a, b) => a + b.sessions, 0) || 1;
    const deviceChipsHtml = devices.length
      ? devices
          .map((d) => `<span class="analytics-mini-pill">${escapeHtml(d.device)}: <strong>${Math.round((d.sessions / totalDevSessions) * 100)}%</strong> (${d.sessions})</span>`)
          .join('')
      : `<span class="analytics-mini-pill">Populates on first visit</span>`;

    const sampleTraffic = getSampleTrafficReportData();
    const liveTrafficSources = (analyticsData && analyticsData.trafficSources) || [];
    const liveRefDomains = (analyticsData && analyticsData.topReferrerDomains) || [];
    const liveCampaigns = (analyticsData && analyticsData.topCampaigns) || [];

    const activeTrafficSources = usePreview ? sampleTraffic.trafficSources : liveTrafficSources;
    const activeRefDomains = usePreview ? sampleTraffic.topReferrerDomains : liveRefDomains;
    const activeCampaigns = usePreview ? sampleTraffic.topCampaigns : liveCampaigns;
    const topTrafficChannel = liveTrafficSources[0] || null;
    const trafficSubTab = state.adminTrafficSubTab || 'channels';
    const utmPresetKey = state.adminUtmPreset || 'meta_paid';
    const utmPreset = UTM_PRESETS[utmPresetKey] || UTM_PRESETS.meta_paid;
    const utmPath = state.adminUtmPath || '/';
    const utmCampaign = state.adminUtmCampaign || '';
    const generatedUtmUrl = buildTaggedUtmUrl(utmPresetKey, utmPath, utmCampaign);

    const trafficSourceRowsHtml = activeTrafficSources.length
      ? activeTrafficSources
          .map((t) => {
            const color = TRAFFIC_SOURCE_COLORS[t.source] || '#64748b';
            return `
              <tr>
                <td>
                  <span style="display:inline-flex;align-items:center;gap:8px;">
                    <span class="analytics-ut-swatch" style="background:${color};"></span>
                    <span>
                      <strong>${escapeHtml(t.source)}</strong>
                      <small style="display:block;color:#64748b;font-size:11px;">${escapeHtml(t.channelGroup || '')}</small>
                    </span>
                  </span>
                </td>
                <td class="num"><strong>${t.sessions.toLocaleString('en-US')}</strong></td>
                <td class="num">${t.sharePct.toFixed(1)}%</td>
                <td class="num">${t.pageviews.toLocaleString('en-US')}</td>
                <td class="num">${t.pagesPerSession.toFixed(1)}</td>
                <td class="num">${t.unitViews.toLocaleString('en-US')}</td>
                <td class="num">${t.phoneClicks}</td>
                <td class="num">${t.leadSubmits}</td>
                <td class="num"><span class="analytics-mini-pill">${t.intentRatePct.toFixed(0)}%</span></td>
                <td class="num"><strong>${t.conversionRatePct.toFixed(1)}%</strong></td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="10" style="text-align:center;color:#64748b;padding:24px;">No website sessions recorded in this timeframe yet. Traffic from Direct, Google, Meta/Facebook, and Referrals is tracked automatically.</td></tr>`;

    const refDomainRowsHtml = activeRefDomains.length
      ? activeRefDomains
          .map((d) => {
            const color = TRAFFIC_SOURCE_COLORS[d.source] || '#64748b';
            return `
              <tr>
                <td><strong>${escapeHtml(d.domain)}</strong></td>
                <td>
                  <span class="traffic-channel-badge" style="border-color:${color};color:${color};">${escapeHtml(d.source)}</span>
                </td>
                <td class="num"><strong>${d.sessions}</strong></td>
                <td class="num">${d.highIntentSessions}</td>
                <td class="num">${d.phoneClicks}</td>
                <td class="num"><strong>${d.leadSubmits}</strong></td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:22px;">No external referring websites captured in this window yet. Visits from Google, Facebook, SR1 Companies, Yelp, or other sites will list their exact domain here.</td></tr>`;

    const campaignRowsHtml = activeCampaigns.length
      ? activeCampaigns
          .map((c) => {
            const color = TRAFFIC_SOURCE_COLORS[c.source] || '#64748b';
            return `
              <tr>
                <td><strong>${escapeHtml(c.campaign)}</strong></td>
                <td>
                  <span class="traffic-channel-badge" style="border-color:${color};color:${color};">${escapeHtml(c.source)}</span>
                </td>
                <td><span style="font-size:12px;color:#475569;">${escapeHtml(c.utmSource || '—')} / ${escapeHtml(c.utmMedium || '—')}</span></td>
                <td class="num"><strong>${c.sessions}</strong></td>
                <td class="num">${c.phoneClicks}</td>
                <td class="num"><strong>${c.leadSubmits}</strong></td>
                <td class="num"><strong>${c.conversionRatePct.toFixed(1)}%</strong></td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:22px;">No UTM campaigns captured yet. Use the <strong>Campaign Link Builder</strong> tab to generate tagged URLs for Meta/FB Paid Ads, Google Ads, or Email campaigns.</td></tr>`;

    const trafficTabBodyHtml =
      trafficSubTab === 'domains'
        ? `
          <div class="analytics-table-scroll">
            <table class="analytics-data-table">
              <thead>
                <tr>
                  <th>Referring Website / Domain</th>
                  <th>Assigned Channel</th>
                  <th class="num">Sessions</th>
                  <th class="num">High-Intent Sess</th>
                  <th class="num">Phone Clicks</th>
                  <th class="num">Leads</th>
                </tr>
              </thead>
              <tbody>${refDomainRowsHtml}</tbody>
            </table>
          </div>
        `
        : trafficSubTab === 'campaigns'
          ? `
            <div class="analytics-table-scroll">
              <table class="analytics-data-table">
                <thead>
                  <tr>
                    <th>Campaign Name (utm_campaign)</th>
                    <th>Channel</th>
                    <th>Source / Medium</th>
                    <th class="num">Sessions</th>
                    <th class="num">Phone Clicks</th>
                    <th class="num">Leads</th>
                    <th class="num">Conv. Rate</th>
                  </tr>
                </thead>
                <tbody>${campaignRowsHtml}</tbody>
              </table>
            </div>
          `
          : trafficSubTab === 'utm_builder'
            ? `
              <div class="utm-builder-panel">
                <div class="utm-builder-grid">
                  <div class="utm-field">
                    <label for="utm-preset-select">Marketing Channel Preset</label>
                    <select id="utm-preset-select" class="admin-select">
                      ${Object.entries(UTM_PRESETS)
                        .map(
                          ([k, p]) =>
                            `<option value="${escapeHtml(k)}" ${utmPresetKey === k ? 'selected' : ''}>${escapeHtml(p.label)} → ${escapeHtml(p.channel)}</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                  <div class="utm-field">
                    <label for="utm-path-select">Destination Page</label>
                    <select id="utm-path-select" class="admin-select">
                      <option value="/" ${utmPath === '/' ? 'selected' : ''}>Homepage (/)</option>
                      <option value="/inventory" ${utmPath === '/inventory' ? 'selected' : ''}>All Rental Equipment (/inventory)</option>
                      <option value="/inventory?category=Excavators" ${utmPath === '/inventory?category=Excavators' ? 'selected' : ''}>Excavators</option>
                      <option value="/inventory?category=Mini%20Skid%20Steers" ${utmPath === '/inventory?category=Mini%20Skid%20Steers' ? 'selected' : ''}>Mini Skid Steers</option>
                      <option value="/inventory?category=Compact%20Track%20Loaders" ${utmPath === '/inventory?category=Compact%20Track%20Loaders' ? 'selected' : ''}>Compact Track Loaders</option>
                      <option value="/inventory?category=Boom%20Lifts%20(Self%20Propelled)" ${utmPath === '/inventory?category=Boom%20Lifts%20(Self%20Propelled)' ? 'selected' : ''}>Boom Lifts</option>
                      <option value="/price-sheet" ${utmPath === '/price-sheet' ? 'selected' : ''}>Price Sheet (/price-sheet)</option>
                      <option value="/reserve" ${utmPath === '/reserve' ? 'selected' : ''}>Reserve Equipment (/reserve)</option>
                    </select>
                  </div>
                  <div class="utm-field">
                    <label for="utm-campaign-input">Campaign Name (Optional)</label>
                    <input
                      type="text"
                      id="utm-campaign-input"
                      class="admin-search-input"
                      placeholder="${escapeHtml(utmPreset.defaultCampaign)}"
                      value="${escapeHtml(utmCampaign)}"
                    />
                  </div>
                </div>
                <div class="utm-output-box">
                  <div class="utm-output-meta">
                    <span class="traffic-channel-badge" style="border-color:${TRAFFIC_SOURCE_COLORS[utmPreset.channel] || '#1e3a5f'};color:${TRAFFIC_SOURCE_COLORS[utmPreset.channel] || '#1e3a5f'};">Tracked as: ${escapeHtml(utmPreset.channel)}</span>
                    <span>${escapeHtml(utmPreset.tip)}</span>
                  </div>
                  <div class="utm-output-row">
                    <input type="text" id="utm-generated-url" class="utm-url-input" readonly value="${escapeHtml(generatedUtmUrl)}" aria-label="Generated campaign tracking URL" />
                    <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" id="utm-copy-btn">📋 Copy Tagged URL</button>
                  </div>
                </div>
                <div class="utm-auto-note">
                  <strong>Automatic Detection Active:</strong> Even without UTMs, the site automatically classifies <strong>Direct Entry</strong>, <strong>Google Organic</strong>, <strong>Google Paid</strong> (<code>gclid</code>/<code>gbraid</code>/<code>wbraid</code>), <strong>Meta/FB Organic</strong> (<code>facebook.com</code>/<code>instagram.com</code>/bare <code>fbclid</code>), <strong>Meta/FB Paid</strong> (paid UTMs or Meta <code>ad_id</code>/<code>campaign_id</code>), <strong>SR1 Companies</strong>, and <strong>Website Referrals</strong> (logging the exact referring domain).
                </div>
              </div>
            `
            : `
              ${renderTrafficSourcesDonutAndBars(activeTrafficSources, escapeHtml)}
              <div class="analytics-table-scroll" style="margin-top:18px;">
                <table class="analytics-data-table">
                  <thead>
                    <tr>
                      <th>Traffic Source</th>
                      <th class="num">Sessions</th>
                      <th class="num">Share</th>
                      <th class="num">Pageviews</th>
                      <th class="num">Pgs / Sess</th>
                      <th class="num">Unit Views</th>
                      <th class="num">Phone Clicks</th>
                      <th class="num">Leads</th>
                      <th class="num">Intent %</th>
                      <th class="num">Conv %</th>
                    </tr>
                  </thead>
                  <tbody>${trafficSourceRowsHtml}</tbody>
                </table>
              </div>
            `;

    const refChipsHtml = referrers.length
      ? referrers
          .slice(0, 6)
          .map((r) => {
            const c = TRAFFIC_SOURCE_COLORS[r.source] || '#475569';
            return `<span class="analytics-mini-pill"><span class="analytics-status-dot" style="background:${c};"></span>${escapeHtml(r.source)}: <strong>${r.sessions}</strong></span>`;
          })
          .join('')
      : `<span class="analytics-mini-pill">Direct · Google · Meta/FB · Referrals</span>`;

    const wowBadgeHtml =
      crmSummary.wowRevenuePct !== null && crmSummary.wowRevenuePct !== undefined
        ? `<span class="analytics-delta-pill ${crmSummary.wowRevenuePct >= 0 ? 'analytics-delta-pill--up' : 'analytics-delta-pill--down'}">${crmSummary.wowRevenuePct >= 0 ? '▲' : '▼'} ${Math.abs(crmSummary.wowRevenuePct).toFixed(1)}% WoW</span>`
        : '';

    const segmentOptions = ['all', 'Earthmoving', 'Aerial & Lifts', 'Attachments', 'Compaction & Concrete', 'Trailers & Haul', 'Landscaping & Tree', 'Power, Air & Tools'];

    return `
      <div class="analytics-workspace">
        <!-- ANALYTICS EXECUTIVE COMMAND HEADER -->
        <div class="analytics-control-bar">
          <div>
            <div class="analytics-title-inline">
              <h2 class="analytics-section-title">Rental Operations, Utilization &amp; Revenue Analytics</h2>
              ${
                hasEzrAssets
                  ? `<span class="analytics-live-badge">EZRentOut Live · ${crmSummary.syncedAssets} Assets</span>`
                  : `<span class="analytics-mini-pill">Awaiting EZRentOut Sync</span>`
              }
            </div>
            <div class="analytics-section-sub">
              ${crmSummary.totalOrders.toLocaleString('en-US')} synced rental orders${
                crmSummary.earliestOrderDate && crmSummary.latestOrderDate
                  ? ` (${escapeHtml(crmSummary.earliestOrderDate)} → ${escapeHtml(crmSummary.latestOrderDate)} · ${crmSummary.weeksCovered} wk${crmSummary.weeksCovered === 1 ? '' : 's'})`
                  : ''
              } · Last sync: <strong>${escapeHtml(fmtRelTime(crmSummary.lastSyncAt))}</strong>
            </div>
          </div>
          <div class="analytics-control-actions">
            <button type="button" class="admin-btn admin-btn--sm" id="analytics-open-daterange-sync-btn">📅 Sync Date Range…</button>
            <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" id="analytics-sync-ezr-btn" ${syncProgress ? 'disabled' : ''}>
              ${syncProgress ? 'Syncing EZRentOut…' : '↻ Quick Sync (30d)'}
            </button>
            <button type="button" class="admin-btn admin-btn--sm" id="analytics-export-csv-btn">⬇ Export CSV</button>
          </div>
        </div>

        ${
          syncProgress
            ? `
            <div class="crm-sync-progress">
              <div class="crm-sync-progress-head">
                <span>${escapeHtml(syncProgress.label || 'Syncing read-only from EZRentOut…')}</span>
                <div style="display:flex;align-items:center;gap:10px;">
                  <strong>${Math.min(100, Math.max(0, Number(syncProgress.pct) || 0))}%</strong>
                  <button type="button" class="admin-btn admin-btn--sm" id="analytics-stop-sync-btn" ${state.adminCrmSyncCancelRequested ? 'disabled' : ''}>
                    ${state.adminCrmSyncCancelRequested ? 'Stopping…' : '⏹ Stop & Finalize'}
                  </button>
                </div>
              </div>
              <div class="crm-sync-progress-track">
                <div class="crm-sync-progress-fill" style="width:${Math.min(100, Math.max(4, Number(syncProgress.pct) || 4))}%;"></div>
              </div>
              ${
                syncProgress.pagesScanned || syncProgress.oldestDateSeen || syncProgress.matchedOrders
                  ? `
                    <div class="crm-sync-telemetry-row">
                      <span>Pages scanned: <strong>${syncProgress.pagesScanned || 0}</strong></span>
                      <span>Orders matched: <strong>${syncProgress.matchedOrders || 0}</strong></span>
                      ${syncProgress.oldestDateSeen ? `<span>Reached date: <strong>${escapeHtml(syncProgress.oldestDateSeen)}</strong></span>` : ''}
                    </div>
                  `
                  : ''
              }
            </div>
          `
            : ''
        }

        ${
          showHistorySyncBanner
            ? `
            <div class="analytics-sync-callout">
              <div>
                <strong>Multi-Week History Ready to Pull:</strong> We upgraded EZRentOut pagination &amp; line-item extraction to pull up to ~800 recent rental orders (months of weekly stats + exact per-unit-type revenue). Click <strong>↻ Sync Latest from EZRentOut</strong> once to populate your full weekly graphs.
              </div>
              <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" id="analytics-sync-ezr-banner-btn">↻ Pull Full History Now</button>
            </div>
          `
            : ''
        }

        <!-- 6 EXECUTIVE OPERATIONAL KPI CARDS -->
        <div class="analytics-kpi-strip">
          <div class="analytics-kpi analytics-kpi--accent">
            <span class="analytics-kpi-label">Synced Rental Revenue</span>
            <strong class="analytics-kpi-val">${fmtCompactMoney(crmSummary.totalRevenue)}</strong>
            <span class="analytics-kpi-sub">Active: ${fmtCompactMoney(crmSummary.activeRevenue)} · Open A/R: ${fmtCompactMoney(crmSummary.openBalance)}</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Live Fleet Utilization</span>
            <strong class="analytics-kpi-val" style="color:${getUtilColor(Number(headlineUtilPct))};">${headlineUtilPct}<small>%</small></strong>
            <span class="analytics-kpi-sub">${headlineOnRent} on rent · ${headlineAvail} avail · ${headlineMaint} maint (${headlineTotalAssets})</span>
          </div>

          <div class="analytics-kpi">
            <div class="analytics-kpi-top-row">
              <span class="analytics-kpi-label">Weekly Run-Rate</span>
              ${wowBadgeHtml}
            </div>
            <strong class="analytics-kpi-val">${fmtCompactMoney(winAvgRev)}<small>/wk</small></strong>
            <span class="analytics-kpi-sub">Avg ${winAvgOrders.toFixed(1)} orders/wk · ${visibleWeeks.length} wk window</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Average Order Value</span>
            <strong class="analytics-kpi-val">${fmtCompactMoney(crmSummary.avgOrderValue)}</strong>
            <span class="analytics-kpi-sub">${crmSummary.totalOrders} orders · ${crmSummary.totalUnitRentals} unit rentals</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Top Revenue Unit Type</span>
            <strong class="analytics-kpi-val analytics-kpi-val--text" title="${escapeHtml(topRevUnitType ? topRevUnitType.unitType : '—')}">${escapeHtml(topRevUnitType ? truncateLabel(topRevUnitType.unitType, 20) : '—')}</strong>
            <span class="analytics-kpi-sub">${
              topRevUnitType
                ? `${fmtCompactMoney(topRevUnitType.totalRevenue)} rev · ${topRevUnitType.utilizationPct.toFixed(1)}% util (${topRevUnitType.onRent}/${topRevUnitType.activeFleet})`
                : 'Sync orders to rank unit types'
            }</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Site Traffic &amp; Leads (${range.toUpperCase()})</span>
            <strong class="analytics-kpi-val">${summary.uniqueSessions.toLocaleString('en-US')} <small>sess</small></strong>
            <span class="analytics-kpi-sub">${
              topTrafficChannel
                ? `Top: ${escapeHtml(topTrafficChannel.source)} (${topTrafficChannel.sharePct.toFixed(0)}%) · `
                : ''
            }${summary.highIntentActions} intent · ${bookedLeads}/${totalLeads} leads (${leadConvPct}%)</span>
          </div>
        </div>

        <!-- SECTION 1: WEEKLY RENTAL PERFORMANCE GRAPHS -->
        <section class="admin-card analytics-card">
          <div class="analytics-card-head">
            <div>
              <h3>Weekly Rental Performance &amp; Revenue Trends</h3>
              <p class="analytics-card-sub">
                ${
                  weeklyChartMode === 'revenue'
                    ? 'Weekly rental revenue (crimson bars), 4-week rolling average (amber dashed), and order count (navy line). Hover any week for details.'
                    : weeklyChartMode === 'units'
                      ? 'Total equipment units rented per week (teal bars) vs. Average Order Value (crimson line). Hover any week for details.'
                      : 'Weekly rental revenue split between Manchester Yard (navy) and Hermon Yard (crimson). Hover any week for details.'
                }
              </p>
            </div>
            <div class="analytics-card-controls">
              <div class="analytics-segmented" role="group" aria-label="Weekly graph mode">
                <button type="button" class="analytics-seg-btn ${weeklyChartMode === 'revenue' ? 'active' : ''}" data-weekly-mode="revenue">Revenue &amp; Orders</button>
                <button type="button" class="analytics-seg-btn ${weeklyChartMode === 'units' ? 'active' : ''}" data-weekly-mode="units">Units &amp; AOV</button>
                <button type="button" class="analytics-seg-btn ${weeklyChartMode === 'branch' ? 'active' : ''}" data-weekly-mode="branch">Branch Split</button>
              </div>
              <div class="analytics-segmented" role="group" aria-label="Weekly timeframe">
                ${[
                  { k: '4w', l: '4W' },
                  { k: '12w', l: '12W' },
                  { k: '26w', l: '26W' },
                  { k: 'all', l: 'All' }
                ]
                  .map(
                    (w) => `
                    <button type="button" class="analytics-seg-btn ${weeklyWindow === w.k ? 'active' : ''}" data-weekly-window="${w.k}">${w.l}</button>
                  `
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div class="analytics-card-body">
            <div class="analytics-legend-bar">
              ${
                weeklyChartMode === 'revenue'
                  ? `
                    <span><i style="background:#c8102e;"></i> Weekly Revenue ($)</span>
                    <span><i style="background:#1e3a5f;"></i> Order Volume</span>
                    <span><i style="background:#d97706;"></i> 4-Week Rolling Avg</span>
                  `
                  : weeklyChartMode === 'units'
                    ? `
                      <span><i style="background:#0f766e;"></i> Units Rented</span>
                      <span><i style="background:#c8102e;"></i> Average Order Value ($)</span>
                    `
                    : `
                      <span><i style="background:#1e3a5f;"></i> Manchester Yard ($)</span>
                      <span><i style="background:#c8102e;"></i> Hermon Yard ($)</span>
                      <span><i style="background:#94a3b8;"></i> Other / Unassigned</span>
                    `
              }
            </div>

            ${renderWeeklyPerformanceSvg(visibleWeeks, weeklyChartMode, escapeHtml)}

            <div class="analytics-branch-calls-strip" style="margin-top:14px;">
              <div>
                <span class="analytics-mini-k">Window Revenue (${weeklyWindow.toUpperCase()})</span>
                <strong>${fmtCompactMoney(winRevenue)}</strong>
              </div>
              <div>
                <span class="analytics-mini-k">Peak Week</span>
                <strong>${peakWeek ? `${fmtCompactMoney(peakWeek.revenue)} (${escapeHtml(peakWeek.label)})` : '—'}</strong>
              </div>
              <div>
                <span class="analytics-mini-k">Orders &amp; Units Rented</span>
                <strong>${winOrders.toLocaleString('en-US')} ord · ${winUnits.toLocaleString('en-US')} units</strong>
              </div>
              <div>
                <span class="analytics-mini-k">Collection Rate</span>
                <strong>${winCollectionPct}% paid</strong>
              </div>
            </div>

            ${
              visibleWeeks.length
                ? `
                <details class="analytics-collapsible" ${visibleWeeks.length <= 8 ? 'open' : ''}>
                  <summary>View Week-by-Week Rental Ledger (${visibleWeeks.length} week${visibleWeeks.length === 1 ? '' : 's'})</summary>
                  <div class="analytics-table-scroll">
                    <table class="analytics-data-table">
                      <thead>
                        <tr>
                          <th>Week (Mon – Sun)</th>
                          <th class="num">Orders</th>
                          <th class="num">Units Rented</th>
                          <th class="num">Revenue</th>
                          <th class="num">Avg Order</th>
                          <th class="num">Manchester</th>
                          <th class="num">Hermon</th>
                          <th class="num">Paid</th>
                          <th>Top Unit Type</th>
                        </tr>
                      </thead>
                      <tbody>${weeklyTableRowsHtml}</tbody>
                    </table>
                  </div>
                </details>
              `
                : ''
            }
          </div>
        </section>

        <!-- SECTION 2: TOTAL REVENUE & UTILIZATION RATE PER UNIT TYPE -->
        <section class="admin-card analytics-card">
          <div class="analytics-card-head">
            <div>
              <h3>Total Revenue &amp; Live Utilization Rate by Unit Type</h3>
              <p class="analytics-card-sub">
                Combines real-time EZRentOut asset availability (${crmSummary.syncedAssets} live assets) with exact line-item rental revenue per unit type.
              </p>
            </div>
            <div class="analytics-card-controls">
              <div class="analytics-segmented" role="group" aria-label="Unit type chart metric">
                <button type="button" class="analytics-seg-btn ${unitTypeChartMetric === 'revenue' ? 'active' : ''}" data-ut-chart="revenue">Revenue $</button>
                <button type="button" class="analytics-seg-btn ${unitTypeChartMetric === 'utilization' ? 'active' : ''}" data-ut-chart="utilization">Utilization %</button>
                <button type="button" class="analytics-seg-btn ${unitTypeChartMetric === 'rev_per_unit' ? 'active' : ''}" data-ut-chart="rev_per_unit">Rev / Unit</button>
                <button type="button" class="analytics-seg-btn ${unitTypeChartMetric === 'rentals' ? 'active' : ''}" data-ut-chart="rentals">Rentals</button>
              </div>
              <select id="analytics-ut-sort" class="admin-select analytics-select-sm" aria-label="Sort unit type table">
                <option value="revenue" ${unitTypeSort === 'revenue' ? 'selected' : ''}>Sort: Total Revenue</option>
                <option value="utilization" ${unitTypeSort === 'utilization' ? 'selected' : ''}>Sort: Utilization %</option>
                <option value="fleet" ${unitTypeSort === 'fleet' ? 'selected' : ''}>Sort: Fleet Size</option>
                <option value="rev_per_unit" ${unitTypeSort === 'rev_per_unit' ? 'selected' : ''}>Sort: Revenue / Unit</option>
                <option value="rentals" ${unitTypeSort === 'rentals' ? 'selected' : ''}>Sort: Rentals Count</option>
              </select>
            </div>
          </div>

          <div class="analytics-card-body">
            <!-- Segment Filter Chips -->
            <div class="analytics-chip-filter-bar">
              ${segmentOptions
                .map(
                  (seg) => `
                  <button type="button" class="analytics-filter-chip ${unitTypeSeg === seg ? 'active' : ''}" data-ut-segment="${escapeHtml(seg)}">
                    ${seg === 'all' ? 'All Segments' : escapeHtml(seg)}
                  </button>
                `
                )
                .join('')}
            </div>

            <!-- Visual Top-12 Bar Comparison -->
            <div class="analytics-ut-bars-grid">
              ${unitTypeBarsHtml}
            </div>

            <!-- Full Unit Type Performance Matrix Table -->
            <div class="analytics-table-scroll" style="margin-top:18px;">
              <table class="analytics-data-table">
                <thead>
                  <tr>
                    <th>Unit Type &amp; Segment</th>
                    <th class="num">Total Fleet</th>
                    <th class="num">On Rent / Avail / Maint</th>
                    <th class="num">Sitting Avail (M / H)</th>
                    <th>Live Utilization %</th>
                    <th class="num">Total Revenue</th>
                    <th class="num">Rentals</th>
                    <th class="num">Rev / Unit</th>
                    <th class="num">Rev Share</th>
                  </tr>
                </thead>
                <tbody>${unitTypeTableRowsHtml}</tbody>
                <tfoot>
                  <tr>
                    <td><strong>Total (${sortedUnitTypes.length} unit types)</strong></td>
                    <td class="num"><strong>${totFleetFiltered}</strong></td>
                    <td class="num"><strong>${totOnRentFiltered} / ${totAvailFiltered} / ${totMaintFiltered}</strong></td>
                    <td class="num"><strong>M: ${totManAvailFiltered} · H: ${totHerAvailFiltered}</strong></td>
                    <td><strong style="color:${getUtilColor(Number(totUtilFiltered))};">${totUtilFiltered}% active util</strong></td>
                    <td class="num"><strong>${fmtCompactMoney(totRevFiltered)}</strong></td>
                    <td class="num"><strong>${totRentalsFiltered}</strong></td>
                    <td class="num"><strong>${totFleetFiltered > 0 ? fmtCompactMoney(totRevFiltered / totFleetFiltered) : '—'}</strong></td>
                    <td class="num"><strong>100%</strong></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </section>

        <!-- SECTION 3: INTERACTIVE SANKEY STUDIO (EZRENTOUT LIVE FLOWS) -->
        <section class="admin-card analytics-card">
          <div class="analytics-card-head">
            <div>
              <div class="analytics-title-inline">
                <h3>${escapeHtml(primarySankeyTitle)}</h3>
                <span class="analytics-live-badge">Interactive Sankey</span>
              </div>
              <p class="analytics-card-sub">${escapeHtml(primarySankeyDesc)}</p>
            </div>
            <div class="analytics-card-controls">
              <div class="analytics-segmented" role="group" aria-label="EZRentOut Sankey view">
                <button type="button" class="analytics-seg-btn ${ezrSankeyView === 'fleet_util' ? 'active' : ''}" data-ezr-sankey-view="fleet_util">Fleet Utilization (686)</button>
                <button type="button" class="analytics-seg-btn ${ezrSankeyView === 'unit_rev' ? 'active' : ''}" data-ezr-sankey-view="unit_rev">Unit Type Revenue</button>
                <button type="button" class="analytics-seg-btn ${ezrSankeyView === 'customer_rev' ? 'active' : ''}" data-ezr-sankey-view="customer_rev">Customer Retention</button>
              </div>
              ${
                ezrSankeyView !== 'fleet_util'
                  ? `
                    <div class="analytics-segmented" role="group" aria-label="Sankey value metric">
                      <button type="button" class="analytics-seg-btn ${ezrMetric === 'revenue' ? 'active' : ''}" data-ezr-metric="revenue">Revenue ($)</button>
                      <button type="button" class="analytics-seg-btn ${ezrMetric === 'orders' ? 'active' : ''}" data-ezr-metric="orders">${ezrSankeyView === 'unit_rev' ? 'Rentals' : 'Orders'}</button>
                    </div>
                  `
                  : ''
              }
              <button type="button" class="admin-btn admin-btn--sm" data-download-svg="${escapeHtml(primarySankeySvgId)}">Export SVG</button>
            </div>
          </div>
          <div class="analytics-card-body analytics-sankey-body">
            ${primarySankeyHtml}
          </div>
        </section>

        <!-- SECTION 4: BRANCH UTILIZATION, STAFF REP LEADERBOARD & TOP REVENUE MACHINES -->
        <div class="analytics-grid-2">
          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Manchester vs. Hermon Yard Utilization</h3>
                <p class="analytics-card-sub">Live active-fleet utilization rings &amp; revenue by branch</p>
              </div>
            </div>
            <div class="analytics-card-body">
              <div class="analytics-branch-grid">${branchesHtml}</div>
            </div>
          </section>

          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Staff Rep Rental Leaderboard</h3>
                <p class="analytics-card-sub">Synced EZRentOut order volume &amp; revenue by rep</p>
              </div>
            </div>
            <div class="analytics-card-body">
              <div class="analytics-rep-list">${repLeaderboardHtml}</div>
            </div>
          </section>
        </div>

        <section class="admin-card analytics-card">
          <div class="analytics-card-head analytics-card-head--compact">
            <div>
              <h3>Top Revenue-Generating Machines</h3>
              <p class="analytics-card-sub">Individual EZRentOut assets ranked by synced rental revenue &amp; frequency</p>
            </div>
            <button type="button" class="admin-btn admin-btn--sm" data-jump-tab="crm">Open Full Orders &amp; Assets in CRM →</button>
          </div>
          <div class="analytics-card-body">
            <div class="analytics-table-scroll">
              <table class="analytics-data-table">
                <thead>
                  <tr>
                    <th class="num" style="width:42px;">#</th>
                    <th>Machine / Asset &amp; Unit Type</th>
                    <th>Live Status</th>
                    <th class="num">Rentals</th>
                    <th class="num">Total Revenue</th>
                  </tr>
                </thead>
                <tbody>${topMachinesHtml}</tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- SECTION 5: WEBSITE TRAFFIC ACQUISITION SANKEY + ATTRIBUTION REPORTING -->
        <section class="admin-card analytics-card">
          <div class="analytics-card-head">
            <div>
              <div class="analytics-title-inline">
                <h3>Website Traffic Sources &amp; Conversion Funnel Sankey</h3>
                ${
                  usePreview && secondarySankeyView !== 'catalog'
                    ? `<span class="analytics-mini-pill" style="background:#fef3c7;color:#92400e;border-color:#fde68a;">Sample Preview</span>`
                    : `<span class="analytics-live-badge">Live Telemetry · ${range.toUpperCase()}</span>`
                }
              </div>
              <p class="analytics-card-sub">${escapeHtml(secondarySankeyDesc)}</p>
            </div>
            <div class="analytics-card-controls">
              <div class="analytics-segmented" role="group" aria-label="Website Sankey mode">
                <button type="button" class="analytics-seg-btn ${secondarySankeyView === 'journey' ? 'active' : ''}" data-sec-sankey="journey">Traffic → Journey</button>
                <button type="button" class="analytics-seg-btn ${secondarySankeyView === 'attribution' ? 'active' : ''}" data-sec-sankey="attribution">Channel → Campaign</button>
                <button type="button" class="analytics-seg-btn ${secondarySankeyView === 'leads' ? 'active' : ''}" data-sec-sankey="leads">Traffic → Leads</button>
                <button type="button" class="analytics-seg-btn ${secondarySankeyView === 'catalog' ? 'active' : ''}" data-sec-sankey="catalog">Catalog Capacity</button>
              </div>
              ${
                secondarySankeyView === 'catalog'
                  ? `
                    <div class="analytics-segmented" role="group" aria-label="Catalog weight">
                      <button type="button" class="analytics-seg-btn ${fleetWeight === 'units' ? 'active' : ''}" data-sankey-weight="units">Units</button>
                      <button type="button" class="analytics-seg-btn ${fleetWeight === 'daily' ? 'active' : ''}" data-sankey-weight="daily">Daily $</button>
                      <button type="button" class="analytics-seg-btn ${fleetWeight === 'monthly' ? 'active' : ''}" data-sankey-weight="monthly">Monthly $</button>
                    </div>
                    <select id="analytics-sankey-right" class="admin-select analytics-select-sm" aria-label="Right column dimension">
                      <option value="tier" ${fleetRight === 'tier' ? 'selected' : ''}>By Daily Rate Tier</option>
                      <option value="status" ${fleetRight === 'status' ? 'selected' : ''}>By Status</option>
                      <option value="make" ${fleetRight === 'make' ? 'selected' : ''}>By OEM Brand</option>
                    </select>
                  `
                  : `
                    <button type="button" class="admin-btn admin-btn--sm" data-toggle-traffic-preview="1" title="Toggle multi-channel sample preview">
                      ${usePreview ? '← Back to Live Data' : '👁 Preview Multi-Channel'}
                    </button>
                  `
              }
              <button type="button" class="admin-btn admin-btn--sm" data-download-svg="${escapeHtml(secondarySankeySvgId)}">Export SVG</button>
            </div>
          </div>
          <div class="analytics-card-body analytics-sankey-body">
            ${secondarySankeyHtml}
          </div>
        </section>

        <!-- SECTION 5B: TRAFFIC SOURCES, REFERRING WEBSITES & CAMPAIGN ATTRIBUTION REPORT -->
        <section class="admin-card analytics-card">
          <div class="analytics-card-head">
            <div>
              <div class="analytics-title-inline">
                <h3>Website Traffic Sources &amp; Marketing Attribution</h3>
                ${
                  usePreview
                    ? `<span class="analytics-mini-pill" style="background:#fef3c7;color:#92400e;border-color:#fde68a;">Sample Preview</span>`
                    : ''
                }
              </div>
              <p class="analytics-card-sub">
                Tracks Direct entry, Google Organic &amp; Paid, Meta/FB Organic &amp; Paid, SR1 Companies, external website referrals, and UTM campaigns through to calls &amp; leads.
              </p>
            </div>
            <div class="analytics-card-controls">
              <div class="analytics-segmented" role="group" aria-label="Traffic attribution report view">
                <button type="button" class="analytics-seg-btn ${trafficSubTab === 'channels' ? 'active' : ''}" data-traffic-tab="channels">Channels</button>
                <button type="button" class="analytics-seg-btn ${trafficSubTab === 'domains' ? 'active' : ''}" data-traffic-tab="domains">Referring Sites (${activeRefDomains.length})</button>
                <button type="button" class="analytics-seg-btn ${trafficSubTab === 'campaigns' ? 'active' : ''}" data-traffic-tab="campaigns">Campaigns (${activeCampaigns.length})</button>
                <button type="button" class="analytics-seg-btn ${trafficSubTab === 'utm_builder' ? 'active' : ''}" data-traffic-tab="utm_builder">🔗 Link Builder</button>
              </div>
              <div class="analytics-segmented" role="group" aria-label="Traffic attribution timeframe">
                ${['7d', '30d', '90d', 'all']
                  .map(
                    (r) => `
                    <button type="button" class="analytics-seg-btn ${range === r ? 'active' : ''}" data-analytics-range="${r}">
                      ${r === 'all' ? 'All' : r.toUpperCase()}
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>
          </div>
          <div class="analytics-card-body">
            ${trafficTabBodyHtml}
          </div>
        </section>

        <!-- WEBSITE TRAFFIC & DEMAND + RATE ARCHITECTURE -->
        <div class="analytics-grid-2">
          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Website Traffic &amp; Call Clicks</h3>
                <p class="analytics-card-sub">Pageviews (navy area) vs. High-Intent Actions (red bars)</p>
              </div>
              <div class="analytics-segmented" role="group" aria-label="Website telemetry timeframe">
                ${['7d', '30d', '90d', 'all']
                  .map(
                    (r) => `
                    <button type="button" class="analytics-seg-btn ${range === r ? 'active' : ''}" data-analytics-range="${r}">
                      ${r === 'all' ? 'All' : r.toUpperCase()}
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>
            <div class="analytics-card-body">
              ${renderTrafficTrendSvg(analyticsData && analyticsData.dailySeries, escapeHtml)}
              <div class="analytics-branch-calls-strip">
                <div><span class="analytics-mini-k">Manchester Calls</span><strong>${summary.manchesterCalls}</strong></div>
                <div><span class="analytics-mini-k">Hermon Calls</span><strong>${summary.hermonCalls}</strong></div>
                <div><span class="analytics-mini-k">Price Sheet Clicks</span><strong>${summary.priceSheetClicks}</strong></div>
                <div><span class="analytics-mini-k">Site Searches</span><strong>${summary.searches}</strong></div>
              </div>
            </div>
          </section>

          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Visitor Demand Signals</h3>
                <p class="analytics-card-sub">What customers click, view &amp; search on the website</p>
              </div>
              <div class="analytics-segmented" role="group" aria-label="Demand signal view">
                <button type="button" class="analytics-seg-btn ${demandSubTab === 'units' ? 'active' : ''}" data-demand-tab="units">Units</button>
                <button type="button" class="analytics-seg-btn ${demandSubTab === 'categories' ? 'active' : ''}" data-demand-tab="categories">Tiles</button>
                <button type="button" class="analytics-seg-btn ${demandSubTab === 'searches' ? 'active' : ''}" data-demand-tab="searches">Searches</button>
              </div>
            </div>
            <div class="analytics-card-body">
              <div class="analytics-demand-list">${demandListHtml}</div>
              <div class="analytics-pills-block">
                <div class="analytics-pills-row">
                  <span class="analytics-pills-label">Sources:</span>
                  ${refChipsHtml}
                </div>
                <div class="analytics-pills-row">
                  <span class="analytics-pills-label">Devices:</span>
                  ${deviceChipsHtml}
                </div>
              </div>
            </div>
          </section>
        </div>

        <div class="analytics-grid-2">
          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Website Rate Architecture &amp; Pricing Tiers</h3>
                <p class="analytics-card-sub">Published daily rental rate distribution (${totalUnits} catalog units)</p>
              </div>
            </div>
            <div class="analytics-card-body">
              ${renderRateHistogramSvg(equipment, escapeHtml)}
              <div class="analytics-branch-calls-strip">
                <div><span class="analytics-mini-k">Avg Daily</span><strong>${fmtCompactMoney(avgDaily)}</strong></div>
                <div><span class="analytics-mini-k">Avg Weekend</span><strong>${fmtCompactMoney(avgWeekend)}</strong></div>
                <div><span class="analytics-mini-k">Avg Weekly</span><strong>${fmtCompactMoney(avgWeekly)}</strong></div>
                <div><span class="analytics-mini-k">Avg Monthly</span><strong>${fmtCompactMoney(avgMonthly)}</strong></div>
              </div>
            </div>
          </section>

          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>OEM Concentration &amp; Catalog Readiness</h3>
                <p class="analytics-card-sub">Brand mix &amp; website merchandising completeness</p>
              </div>
            </div>
            <div class="analytics-card-body">
              ${renderBrandDonutAndList(equipment, escapeHtml)}
              <div class="analytics-health-list" style="margin-top:16px;padding-top:14px;border-top:1px solid #e2e8f0;">
                ${healthHtml}
              </div>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // INTERACTIVITY & EVENT BINDING (Strict CSP — Zero Inline Handlers)
  // =========================================================================
  function bindSankeyInteractions(onCategoryJump) {
    document.querySelectorAll('[data-sankey-root]').forEach((stage) => {
      const id = stage.getAttribute('data-sankey-root');
      const svg = stage.querySelector('svg');
      const tooltip = stage.querySelector(`[data-sankey-tooltip="${id}"]`);
      if (!svg || !tooltip) return;

      const allLinks = Array.from(svg.querySelectorAll('[data-sankey-link]'));
      const allNodes = Array.from(svg.querySelectorAll('[data-sankey-node]'));

      const clearHighlights = () => {
        allLinks.forEach((el) => el.classList.remove('is-active', 'is-dimmed'));
        allNodes.forEach((el) => el.classList.remove('is-active', 'is-dimmed'));
        tooltip.hidden = true;
      };

      const positionTooltip = (evt) => {
        const rect = stage.getBoundingClientRect();
        let left = evt.clientX - rect.left + 14;
        let top = evt.clientY - rect.top - 10;
        const tw = tooltip.offsetWidth || 220;
        const th = tooltip.offsetHeight || 72;
        if (left + tw > rect.width - 10) left = Math.max(8, evt.clientX - rect.left - tw - 14);
        if (top + th > rect.height - 8) top = Math.max(8, rect.height - th - 8);
        if (top < 8) top = 8;
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
      };

      svg.addEventListener('mousemove', (evt) => {
        const linkEl = evt.target.closest('[data-sankey-link]');
        const nodeEl = evt.target.closest('[data-sankey-node]');

        if (linkEl) {
          const srcId = linkEl.getAttribute('data-src');
          const tgtId = linkEl.getAttribute('data-tgt');
          allLinks.forEach((el) => {
            el.classList.toggle('is-active', el === linkEl);
            el.classList.toggle('is-dimmed', el !== linkEl);
          });
          allNodes.forEach((el) => {
            const nid = el.getAttribute('data-sankey-node');
            const hit = nid === srcId || nid === tgtId;
            el.classList.toggle('is-active', hit);
            el.classList.toggle('is-dimmed', !hit);
          });

          const sLbl = linkEl.getAttribute('data-src-label') || '';
          const tLbl = linkEl.getAttribute('data-tgt-label') || '';
          const valText = linkEl.getAttribute('data-val-text') || '';
          const srcPct = linkEl.getAttribute('data-src-pct') || '0';
          const totPct = linkEl.getAttribute('data-tot-pct') || '0';

          tooltip.innerHTML = '';
          const titleDiv = document.createElement('div');
          titleDiv.className = 'sankey-tt-title';
          titleDiv.textContent = `${sLbl} → ${tLbl}`;
          const valDiv = document.createElement('div');
          valDiv.className = 'sankey-tt-val';
          valDiv.textContent = valText;
          const metaDiv = document.createElement('div');
          metaDiv.className = 'sankey-tt-meta';
          metaDiv.textContent = `${srcPct}% of ${sLbl} · ${totPct}% of total`;
          tooltip.append(titleDiv, valDiv, metaDiv);
          tooltip.hidden = false;
          positionTooltip(evt);
          return;
        }

        if (nodeEl) {
          const nid = nodeEl.getAttribute('data-sankey-node');
          const connectedNodes = new Set([nid]);
          allLinks.forEach((el) => {
            const s = el.getAttribute('data-src');
            const t = el.getAttribute('data-tgt');
            const hit = s === nid || t === nid;
            el.classList.toggle('is-active', hit);
            el.classList.toggle('is-dimmed', !hit);
            if (hit) {
              connectedNodes.add(s);
              connectedNodes.add(t);
            }
          });
          allNodes.forEach((el) => {
            const id2 = el.getAttribute('data-sankey-node');
            el.classList.toggle('is-active', connectedNodes.has(id2));
            el.classList.toggle('is-dimmed', !connectedNodes.has(id2));
          });

          const nLbl = nodeEl.getAttribute('data-node-label') || '';
          const nCol = nodeEl.getAttribute('data-node-col') || '';
          const nVal = nodeEl.getAttribute('data-node-val') || '';
          const nPct = nodeEl.getAttribute('data-node-pct') || '0';
          const canJump = Boolean(nodeEl.getAttribute('data-filter-category'));

          tooltip.innerHTML = '';
          const titleDiv = document.createElement('div');
          titleDiv.className = 'sankey-tt-title';
          titleDiv.textContent = nLbl;
          const valDiv = document.createElement('div');
          valDiv.className = 'sankey-tt-val';
          valDiv.textContent = `${nVal} (${nPct}% of ${nCol})`;
          tooltip.append(titleDiv, valDiv);
          if (canJump) {
            const hintDiv = document.createElement('div');
            hintDiv.className = 'sankey-tt-meta';
            hintDiv.textContent = 'Click to view units in Equipment & Rates';
            tooltip.append(hintDiv);
          }
          tooltip.hidden = false;
          positionTooltip(evt);
          return;
        }

        clearHighlights();
      });

      svg.addEventListener('mouseleave', clearHighlights);

      svg.addEventListener('click', (evt) => {
        const nodeEl = evt.target.closest('[data-filter-category]');
        if (!nodeEl) return;
        const cat = nodeEl.getAttribute('data-filter-category');
        if (cat && onCategoryJump) onCategoryJump(cat);
      });
    });
  }

  function downloadSvgById(svgId, filename) {
    const svgEl = document.getElementById(`sankey-svg-${svgId}`);
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = `
      text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      .sankey-col-title { font-size: 11px; font-weight: 700; fill: #475569; text-transform: uppercase; letter-spacing: 0.7px; }
      .sankey-node-label { font-size: 12px; font-weight: 700; fill: #0f172a; }
      .sankey-node-label--sm { font-size: 10.5px; }
      .sankey-node-sub { font-size: 10.5px; fill: #64748b; }
      .sankey-label-pill { fill: rgba(255,255,255,0.88); }
      .sankey-link { fill-opacity: 0.42; }
    `;
    clone.insertBefore(style, clone.firstChild);
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('width', '100%');
    bg.setAttribute('height', '100%');
    bg.setAttribute('fill', '#ffffff');
    clone.insertBefore(bg, style.nextSibling);

    const blob = new Blob([new XMLSerializer().serializeToString(clone)], {
      type: 'image/svg+xml;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function csvCell(val) {
    return `"${String(val ?? '').replace(/"/g, '""')}"`;
  }

  function exportAnalyticsReportCsv(equipment, analyticsData) {
    const crm = (analyticsData && analyticsData.crm) || {};
    const rows = [];

    // Section 1: EZRentOut Unit Type Revenue & Utilization
    rows.push('"=== EZRENTOUT UNIT TYPE REVENUE & LIVE UTILIZATION ==="');
    rows.push(
      ['unit_type', 'segment', 'total_fleet', 'on_rent', 'available', 'maintenance', 'live_utilization_pct', 'total_revenue', 'rental_count', 'revenue_per_unit', 'revenue_share_pct'].join(',')
    );
    for (const u of crm.unitTypeStats || []) {
      rows.push(
        [
          u.unitType,
          u.segment,
          u.totalUnits,
          u.onRent,
          u.available,
          u.maintenance,
          u.utilizationPct.toFixed(1),
          u.totalRevenue.toFixed(2),
          u.rentalCount,
          u.revenuePerUnit.toFixed(2),
          u.revenueSharePct.toFixed(1)
        ]
          .map(csvCell)
          .join(',')
      );
    }

    // Section 2: Weekly Rental Stats
    rows.push('');
    rows.push('"=== WEEKLY RENTAL STATS (MON-SUN) ==="');
    rows.push(
      ['week_start', 'week_end', 'orders', 'units_rented', 'total_revenue', 'avg_order_value', 'manchester_revenue', 'hermon_revenue', 'paid_amount', 'balance_due', 'top_unit_type'].join(',')
    );
    for (const w of crm.weeklyStats || []) {
      rows.push(
        [
          w.weekStart,
          w.weekEnd,
          w.orders,
          w.unitsRented,
          w.revenue.toFixed(2),
          w.avgOrderValue.toFixed(2),
          w.manchesterRevenue.toFixed(2),
          w.hermonRevenue.toFixed(2),
          w.paidAmount.toFixed(2),
          w.balanceDue.toFixed(2),
          w.topUnitType
        ]
          .map(csvCell)
          .join(',')
      );
    }

    // Section 3: Website Telemetry Summary
    if (analyticsData && analyticsData.summary) {
      const s = analyticsData.summary;
      rows.push('');
      rows.push('"=== WEBSITE TELEMETRY SUMMARY ==="');
      rows.push(`"RANGE","${analyticsData.range}"`);
      rows.push(`"UNIQUE_SESSIONS","${s.uniqueSessions}"`);
      rows.push(`"PAGEVIEWS","${s.pageviews}"`);
      rows.push(`"PHONE_CLICKS_MANCHESTER","${s.manchesterCalls}"`);
      rows.push(`"PHONE_CLICKS_HERMON","${s.hermonCalls}"`);
      rows.push(`"PRICE_SHEET_CLICKS","${s.priceSheetClicks}"`);
      rows.push(`"LEAD_SUBMITS","${s.leadSubmits}"`);
    }

    // Section 4: Website Traffic Sources & Attribution
    if (analyticsData && Array.isArray(analyticsData.trafficSources) && analyticsData.trafficSources.length) {
      rows.push('');
      rows.push('"=== WEBSITE TRAFFIC SOURCES & ATTRIBUTION ==="');
      rows.push(
        ['traffic_source', 'channel_group', 'sessions', 'share_pct', 'pageviews', 'pages_per_session', 'unit_views', 'phone_clicks', 'lead_submits', 'intent_rate_pct', 'conversion_rate_pct'].join(',')
      );
      for (const t of analyticsData.trafficSources) {
        rows.push(
          [
            t.source,
            t.channelGroup,
            t.sessions,
            t.sharePct.toFixed(1),
            t.pageviews,
            t.pagesPerSession.toFixed(1),
            t.unitViews,
            t.phoneClicks,
            t.leadSubmits,
            t.intentRatePct.toFixed(1),
            t.conversionRatePct.toFixed(1)
          ]
            .map(csvCell)
            .join(',')
        );
      }
    }

    if (analyticsData && Array.isArray(analyticsData.topReferrerDomains) && analyticsData.topReferrerDomains.length) {
      rows.push('');
      rows.push('"=== TOP REFERRING DOMAINS ==="');
      rows.push(['domain', 'channel', 'sessions', 'high_intent_sessions', 'phone_clicks', 'lead_submits'].join(','));
      for (const d of analyticsData.topReferrerDomains) {
        rows.push([d.domain, d.source, d.sessions, d.highIntentSessions, d.phoneClicks, d.leadSubmits].map(csvCell).join(','));
      }
    }

    if (analyticsData && Array.isArray(analyticsData.topCampaigns) && analyticsData.topCampaigns.length) {
      rows.push('');
      rows.push('"=== TOP UTM CAMPAIGNS ==="');
      rows.push(['campaign', 'channel', 'utm_source', 'utm_medium', 'sessions', 'phone_clicks', 'lead_submits', 'conversion_rate_pct'].join(','));
      for (const c of analyticsData.topCampaigns) {
        rows.push(
          [c.campaign, c.source, c.utmSource, c.utmMedium, c.sessions, c.phoneClicks, c.leadSubmits, c.conversionRatePct.toFixed(1)]
            .map(csvCell)
            .join(',')
        );
      }
    }

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mer-rental-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function bindAnalyticsEvents(root, ctx) {
    const { state, rerender, onRangeChange, onJumpCategory, onJumpTab, openDateRangeSync, triggerSync, showToast, equipment, analyticsData } = ctx;

    bindSankeyInteractions((cat) => {
      if (onJumpCategory) onJumpCategory(cat);
    });

    // Open Date-Range Sync Control Center
    const openDrBtn = document.getElementById('analytics-open-daterange-sync-btn');
    if (openDrBtn && openDateRangeSync) {
      openDrBtn.addEventListener('click', () => openDateRangeSync());
    }

    // Stop & Finalize active sync
    const stopBtn = document.getElementById('analytics-stop-sync-btn');
    if (stopBtn) {
      stopBtn.addEventListener('click', () => {
        state.adminCrmSyncCancelRequested = true;
        stopBtn.disabled = true;
        stopBtn.textContent = 'Stopping…';
        if (showToast) showToast('Stopping scan cleanly and finalizing pulled orders…');
      });
    }

    // Sync Now from EZRentOut buttons
    ['analytics-sync-ezr-btn', 'analytics-sync-ezr-banner-btn'].forEach((btnId) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener('click', () => {
          if (triggerSync) triggerSync();
        });
      }
    });

    // Website Range switcher
    document.querySelectorAll('[data-analytics-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextRange = btn.getAttribute('data-analytics-range');
        if (nextRange && nextRange !== state.adminAnalyticsRange) {
          state.adminAnalyticsRange = nextRange;
          if (onRangeChange) onRangeChange(nextRange);
        }
      });
    });

    // Weekly Graph controls
    document.querySelectorAll('[data-weekly-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminWeeklyChartMode = btn.getAttribute('data-weekly-mode');
        rerender();
      });
    });
    document.querySelectorAll('[data-weekly-window]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminWeeklyWindow = btn.getAttribute('data-weekly-window');
        rerender();
      });
    });

    // Unit Type Matrix controls
    document.querySelectorAll('[data-ut-chart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminUnitTypeChartMetric = btn.getAttribute('data-ut-chart');
        rerender();
      });
    });
    document.querySelectorAll('[data-ut-segment]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminUnitTypeSegment = btn.getAttribute('data-ut-segment');
        rerender();
      });
    });
    const utSortSel = document.getElementById('analytics-ut-sort');
    if (utSortSel) {
      utSortSel.addEventListener('change', (e) => {
        state.adminUnitTypeSort = e.target.value;
        rerender();
      });
    }

    // Primary EZRentOut Sankey controls
    document.querySelectorAll('[data-ezr-sankey-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminEzrSankeyView = btn.getAttribute('data-ezr-sankey-view');
        rerender();
      });
    });
    document.querySelectorAll('[data-ezr-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminEzrSankeyMetric = btn.getAttribute('data-ezr-metric');
        rerender();
      });
    });

    // Secondary Website/Catalog Sankey controls
    document.querySelectorAll('[data-sec-sankey]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminSecondarySankeyView = btn.getAttribute('data-sec-sankey');
        rerender();
      });
    });
    document.querySelectorAll('[data-sankey-weight]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminSankeyWeight = btn.getAttribute('data-sankey-weight');
        rerender();
      });
    });
    const rightSel = document.getElementById('analytics-sankey-right');
    if (rightSel) {
      rightSel.addEventListener('change', (e) => {
        state.adminSankeyRight = e.target.value;
        rerender();
      });
    }

    // Multi-channel Traffic Sample Preview toggle
    document.querySelectorAll('[data-toggle-traffic-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminAnalyticsPreview = !state.adminAnalyticsPreview;
        rerender();
      });
    });

    // Traffic Attribution sub-tabs (Channels / Referring Sites / Campaigns / Link Builder)
    document.querySelectorAll('[data-traffic-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminTrafficSubTab = btn.getAttribute('data-traffic-tab');
        rerender();
      });
    });

    // UTM Campaign Link Builder controls
    const utmPresetSel = document.getElementById('utm-preset-select');
    if (utmPresetSel) {
      utmPresetSel.addEventListener('change', (e) => {
        state.adminUtmPreset = e.target.value;
        rerender();
      });
    }
    const utmPathSel = document.getElementById('utm-path-select');
    if (utmPathSel) {
      utmPathSel.addEventListener('change', (e) => {
        state.adminUtmPath = e.target.value;
        rerender();
      });
    }
    const utmCampInput = document.getElementById('utm-campaign-input');
    const utmUrlOut = document.getElementById('utm-generated-url');
    if (utmCampInput) {
      utmCampInput.addEventListener('input', (e) => {
        state.adminUtmCampaign = e.target.value;
        if (utmUrlOut) {
          utmUrlOut.value = buildTaggedUtmUrl(state.adminUtmPreset || 'meta_paid', state.adminUtmPath || '/', state.adminUtmCampaign);
        }
      });
    }
    const utmCopyBtn = document.getElementById('utm-copy-btn');
    if (utmCopyBtn && utmUrlOut) {
      utmCopyBtn.addEventListener('click', async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(utmUrlOut.value);
          } else {
            utmUrlOut.select();
            document.execCommand('copy');
          }
          if (showToast) showToast('Tagged tracking URL copied to clipboard!');
        } catch {
          utmUrlOut.select();
          if (showToast) showToast('URL selected — press Ctrl/Cmd+C to copy.');
        }
      });
    }

    // Category / Tab jumps
    document.querySelectorAll('[data-jump-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-jump-category');
        if (cat && onJumpCategory) onJumpCategory(cat);
      });
    });
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-jump-tab');
        if (tab && onJumpTab) onJumpTab(tab);
      });
    });

    // Demand signals mini tabs
    document.querySelectorAll('[data-demand-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminDemandSubTab = btn.getAttribute('data-demand-tab');
        rerender();
      });
    });

    // SVG export buttons
    document.querySelectorAll('[data-download-svg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const svgId = btn.getAttribute('data-download-svg');
        downloadSvgById(svgId, `mer-sankey-${svgId}-${new Date().toISOString().slice(0, 10)}.svg`);
        if (showToast) showToast('Sankey diagram exported as SVG.');
      });
    });

    // CSV export
    const csvBtn = document.getElementById('analytics-export-csv-btn');
    if (csvBtn) {
      csvBtn.addEventListener('click', () => {
        exportAnalyticsReportCsv(equipment, analyticsData);
        if (showToast) showToast('Full analytics report exported to CSV.');
      });
    }

    // Weekly SVG Chart Interactive Tooltip
    const weeklyStage = document.querySelector('[data-weekly-stage="1"]');
    if (weeklyStage) {
      const tip = weeklyStage.querySelector('[data-weekly-tooltip="1"]');
      const svg = weeklyStage.querySelector('svg');
      if (tip && svg) {
        svg.addEventListener('mousemove', (evt) => {
          const hit = evt.target.closest('.weekly-hit-col');
          if (!hit) {
            tip.hidden = true;
            return;
          }
          const start = hit.getAttribute('data-wk-start') || '';
          const end = hit.getAttribute('data-wk-end') || '';
          const rev = Number(hit.getAttribute('data-wk-rev')) || 0;
          const ord = Number(hit.getAttribute('data-wk-ord')) || 0;
          const units = Number(hit.getAttribute('data-wk-units')) || 0;
          const aov = Number(hit.getAttribute('data-wk-aov')) || 0;
          const man = Number(hit.getAttribute('data-wk-man')) || 0;
          const her = Number(hit.getAttribute('data-wk-her')) || 0;
          const topUt = hit.getAttribute('data-wk-top') || '';

          tip.innerHTML = '';
          const t1 = document.createElement('div');
          t1.className = 'sankey-tt-title';
          t1.textContent = `Week of ${start} → ${end}`;
          const t2 = document.createElement('div');
          t2.className = 'sankey-tt-val';
          t2.textContent = `${fmtCompactMoney(rev)} · ${ord} order${ord === 1 ? '' : 's'} · ${units} unit${units === 1 ? '' : 's'}`;
          const t3 = document.createElement('div');
          t3.className = 'sankey-tt-meta';
          t3.textContent = `AOV ${fmtCompactMoney(aov)} · Manchester ${fmtCompactMoney(man)} · Hermon ${fmtCompactMoney(her)}`;
          tip.append(t1, t2, t3);
          if (topUt) {
            const t4 = document.createElement('div');
            t4.className = 'sankey-tt-meta';
            t4.textContent = `Top unit type: ${topUt}`;
            tip.append(t4);
          }

          tip.hidden = false;
          const rect = weeklyStage.getBoundingClientRect();
          let left = evt.clientX - rect.left + 14;
          let top = evt.clientY - rect.top - 12;
          const tw = tip.offsetWidth || 250;
          if (left + tw > rect.width - 10) left = Math.max(8, evt.clientX - rect.left - tw - 14);
          tip.style.left = `${left}px`;
          tip.style.top = `${Math.max(8, top)}px`;
        });
        svg.addEventListener('mouseleave', () => {
          tip.hidden = true;
        });
      }
    }

    // Daily Website Traffic Trend Tooltip
    const trendStage = document.querySelector('[data-trend-stage="1"]');
    if (trendStage) {
      const tip = trendStage.querySelector('[data-trend-tooltip="1"]');
      const svg = trendStage.querySelector('svg');
      if (tip && svg) {
        svg.addEventListener('mousemove', (evt) => {
          const hit = evt.target.closest('.trend-hit-col');
          if (!hit) {
            tip.hidden = true;
            return;
          }
          const d = hit.getAttribute('data-trend-date') || '';
          const pv = hit.getAttribute('data-trend-pv') || '0';
          const sess = hit.getAttribute('data-trend-sess') || '0';
          const act = hit.getAttribute('data-trend-act') || '0';

          tip.innerHTML = '';
          const t1 = document.createElement('div');
          t1.className = 'sankey-tt-title';
          t1.textContent = d;
          const t2 = document.createElement('div');
          t2.className = 'sankey-tt-val';
          t2.textContent = `${pv} pageviews · ${sess} sessions`;
          const t3 = document.createElement('div');
          t3.className = 'sankey-tt-meta';
          t3.textContent = `${act} high-intent action${act === '1' ? '' : 's'}`;
          tip.append(t1, t2, t3);
          tip.hidden = false;

          const rect = trendStage.getBoundingClientRect();
          let left = evt.clientX - rect.left + 12;
          let top = evt.clientY - rect.top - 12;
          if (left + 190 > rect.width) left = Math.max(8, evt.clientX - rect.left - 196);
          tip.style.left = `${left}px`;
          tip.style.top = `${Math.max(8, top)}px`;
        });
        svg.addEventListener('mouseleave', () => {
          tip.hidden = true;
        });
      }
    }
  }

  window.MERAnalytics = {
    renderAnalyticsTab,
    bindAnalyticsEvents
  };
})();
