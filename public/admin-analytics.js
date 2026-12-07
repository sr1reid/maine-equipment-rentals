/**
 * Maine Equipment Rentals — Admin Analytics & Interactive Sankey Engine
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
    'On Rent': '#d97706',
    'Maintenance': '#dc2626',
    'Unavailable': '#64748b',
    'Sold': '#334155'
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
    if (n >= 10000) return '$' + Math.round(n).toLocaleString('en-US');
    return '$' + Math.round(n).toLocaleString('en-US');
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
      if (val >= 1000) return '$' + (val / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
      return '$' + Math.round(val).toLocaleString('en-US');
    }
    return Math.round(val).toLocaleString('en-US');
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
      /^(other|call for rate|general browse|catalog browse|archived|unavailable)/i.test(lbl || '');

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

    // Compute per-column totals and a clean unified height scale
    const colTotals = colBuckets.map((b) => b.reduce((acc, n) => acc + n.value, 0));
    const grandTotal = colTotals[0] || 1;

    // Position nodes column by column
    const innerW = width - sidePad * 2 - nodeW;
    const colStep = numCols > 1 ? innerW / (numCols - 1) : 0;

    for (let c = 0; c < numCols; c++) {
      const bucket = colBuckets[c];
      const totalGap = Math.max(0, bucket.length - 1) * nodePad;
      const availForBars = Math.max(40, usableH - totalGap);
      const colSum = colTotals[c] || 1;

      // Raw heights with min floor, then normalize to fit availForBars cleanly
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

    // Sort incident links by opposite endpoint y to minimize crossings
    for (const node of nodeMap.values()) {
      node.outLinks.sort((a, b) => (nodeMap.get(a.target)?.y || 0) - (nodeMap.get(b.target)?.y || 0));
      node.inLinks.sort((a, b) => (nodeMap.get(a.source)?.y || 0) - (nodeMap.get(b.source)?.y || 0));
    }

    // Precompute stacked source & target y intervals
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

    // Target intervals in target's sorted inLinks order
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

    // Build SVG defs (gradients) + ribbons + nodes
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
      return `
        <text class="sankey-col-title" x="${tx.toFixed(1)}" y="21" text-anchor="${anchor}">${escapeHtml(title)}</text>
      `;
    });

    const nodeEls = [];
    for (let c = 0; c < numCols; c++) {
      for (const n of colBuckets[c]) {
        const pct = ((n.value / (colTotals[c] || 1)) * 100).toFixed(1);
        const valText = fmtValue(n.value, valueType, unitSingular, unitPlural);
        const shortVal = fmtShortValue(n.value, valueType);
        const midY = n.y + n.h / 2;
        const maxChars = c === 0 || c === numCols - 1 ? 22 : 20;
        const dispLabel = truncateLabel(n.label, maxChars);

        let labelMarkup = '';
        if (c === 0) {
          // Right-aligned in left margin — completely clear of ribbons
          const lx = n.x - 10;
          labelMarkup = `
            <text class="sankey-node-label" x="${lx.toFixed(1)}" y="${(midY - 2).toFixed(1)}" text-anchor="end">${escapeHtml(dispLabel)}</text>
            <text class="sankey-node-sub" x="${lx.toFixed(1)}" y="${(midY + 11).toFixed(1)}" text-anchor="end">${escapeHtml(shortVal)} · ${pct}%</text>
          `;
        } else if (c === numCols - 1) {
          // Left-aligned in right margin — completely clear of ribbons
          const lx = n.x + nodeW + 10;
          labelMarkup = `
            <text class="sankey-node-label" x="${lx.toFixed(1)}" y="${(midY - 2).toFixed(1)}" text-anchor="start">${escapeHtml(dispLabel)}</text>
            <text class="sankey-node-sub" x="${lx.toFixed(1)}" y="${(midY + 11).toFixed(1)}" text-anchor="start">${escapeHtml(shortVal)} · ${pct}%</text>
          `;
        } else {
          // Interior column: crisp translucent white pill beside node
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
                : `<text class="sankey-node-label sankey-node-label--sm" x="${lx.toFixed(1)}" y="${(midY + 3.5).toFixed(1)}" text-anchor="start">${escapeHtml(truncateLabel(n.label, 16))} (${escapeHtml(shortVal)})</text>`
            }
          `;
        }

        const clickableAttr = n.filterCategory
          ? ` data-filter-category="${escapeHtml(n.filterCategory)}"`
          : '';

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
  // FLEET SANKEY DATA BUILDER (100% Live from Equipment Table)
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
      if (!nodesMap.has(id)) {
        nodesMap.set(id, { id, label, col, color, ...extra });
      }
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
      addNode(catId, catLabel, 1, catLabel === 'Other Categories' ? '#64748b' : segColor, {
        filterCategory: catFilter
      });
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
        ? 'Fleet Status'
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
      height: 470
    };
  }

  // =========================================================================
  // JOURNEY & LEAD PIPELINE SANKEY BUILDERS
  // =========================================================================
  function buildJourneySankeyConfig(analyticsData, usePreview) {
    const rawLinks =
      !usePreview && analyticsData && analyticsData.journeySankey && analyticsData.journeySankey.links
        ? analyticsData.journeySankey.links
        : [];

    const sourceLinks = usePreview
      ? [
          { source: 'src:Google', target: 'land:Homepage', sourceLabel: 'Google', targetLabel: 'Homepage', value: 142 },
          { source: 'src:Google', target: 'land:Inventory Catalog', sourceLabel: 'Google', targetLabel: 'Inventory Catalog', value: 84 },
          { source: 'src:Google', target: 'land:Price Sheet', sourceLabel: 'Google', targetLabel: 'Price Sheet', value: 36 },
          { source: 'src:Direct', target: 'land:Homepage', sourceLabel: 'Direct', targetLabel: 'Homepage', value: 78 },
          { source: 'src:Direct', target: 'land:Price Sheet', sourceLabel: 'Direct', targetLabel: 'Price Sheet', value: 44 },
          { source: 'src:Direct', target: 'land:Locations & Hours', sourceLabel: 'Direct', targetLabel: 'Locations & Hours', value: 26 },
          { source: 'src:Facebook', target: 'land:Homepage', sourceLabel: 'Facebook', targetLabel: 'Homepage', value: 46 },
          { source: 'src:Facebook', target: 'land:Inventory Catalog', sourceLabel: 'Facebook', targetLabel: 'Inventory Catalog', value: 22 },
          { source: 'src:SR1 Companies', target: 'land:Homepage', sourceLabel: 'SR1 Companies', targetLabel: 'Homepage', value: 30 },

          { source: 'land:Homepage', target: 'focus:Excavators', sourceLabel: 'Homepage', targetLabel: 'Excavators', value: 94 },
          { source: 'land:Homepage', target: 'focus:Compact Track Loaders', sourceLabel: 'Homepage', targetLabel: 'Compact Track Loaders', value: 66 },
          { source: 'land:Homepage', target: 'focus:Skid Steer Loaders', sourceLabel: 'Homepage', targetLabel: 'Skid Steer Loaders', value: 52 },
          { source: 'land:Homepage', target: 'focus:Trailers', sourceLabel: 'Homepage', targetLabel: 'Trailers', value: 44 },
          { source: 'land:Homepage', target: 'focus:General Browse', sourceLabel: 'Homepage', targetLabel: 'General Browse', value: 40 },
          { source: 'land:Inventory Catalog', target: 'focus:Excavators', sourceLabel: 'Inventory Catalog', targetLabel: 'Excavators', value: 34 },
          { source: 'land:Inventory Catalog', target: 'focus:Boom Lifts (Self Propelled)', sourceLabel: 'Inventory Catalog', targetLabel: 'Boom Lifts (Self Propelled)', value: 32 },
          { source: 'land:Inventory Catalog', target: 'focus:Trailers', sourceLabel: 'Inventory Catalog', targetLabel: 'Trailers', value: 24 },
          { source: 'land:Inventory Catalog', target: 'focus:Other Equipment', sourceLabel: 'Inventory Catalog', targetLabel: 'Other Equipment', value: 16 },
          { source: 'land:Price Sheet', target: 'focus:General Browse', sourceLabel: 'Price Sheet', targetLabel: 'General Browse', value: 80 },
          { source: 'land:Locations & Hours', target: 'focus:General Browse', sourceLabel: 'Locations & Hours', targetLabel: 'General Browse', value: 26 },

          { source: 'focus:Excavators', target: 'out:Lead Submitted', sourceLabel: 'Excavators', targetLabel: 'Lead Submitted', value: 28 },
          { source: 'focus:Excavators', target: 'out:Phone Call Click', sourceLabel: 'Excavators', targetLabel: 'Phone Call Click', value: 36 },
          { source: 'focus:Excavators', target: 'out:Unit Deep Dive', sourceLabel: 'Excavators', targetLabel: 'Unit Deep Dive', value: 44 },
          { source: 'focus:Excavators', target: 'out:Catalog Browse', sourceLabel: 'Excavators', targetLabel: 'Catalog Browse', value: 20 },
          { source: 'focus:Compact Track Loaders', target: 'out:Lead Submitted', sourceLabel: 'Compact Track Loaders', targetLabel: 'Lead Submitted', value: 16 },
          { source: 'focus:Compact Track Loaders', target: 'out:Phone Call Click', sourceLabel: 'Compact Track Loaders', targetLabel: 'Phone Call Click', value: 22 },
          { source: 'focus:Compact Track Loaders', target: 'out:Unit Deep Dive', sourceLabel: 'Compact Track Loaders', targetLabel: 'Unit Deep Dive', value: 28 },
          { source: 'focus:Skid Steer Loaders', target: 'out:Lead Submitted', sourceLabel: 'Skid Steer Loaders', targetLabel: 'Lead Submitted', value: 12 },
          { source: 'focus:Skid Steer Loaders', target: 'out:Phone Call Click', sourceLabel: 'Skid Steer Loaders', targetLabel: 'Phone Call Click', value: 16 },
          { source: 'focus:Skid Steer Loaders', target: 'out:Unit Deep Dive', sourceLabel: 'Skid Steer Loaders', targetLabel: 'Unit Deep Dive', value: 24 },
          { source: 'focus:Boom Lifts (Self Propelled)', target: 'out:Lead Submitted', sourceLabel: 'Boom Lifts (Self Propelled)', targetLabel: 'Lead Submitted', value: 9 },
          { source: 'focus:Boom Lifts (Self Propelled)', target: 'out:Phone Call Click', sourceLabel: 'Boom Lifts (Self Propelled)', targetLabel: 'Phone Call Click', value: 11 },
          { source: 'focus:Boom Lifts (Self Propelled)', target: 'out:Unit Deep Dive', sourceLabel: 'Boom Lifts (Self Propelled)', targetLabel: 'Unit Deep Dive', value: 12 },
          { source: 'focus:Trailers', target: 'out:Phone Call Click', sourceLabel: 'Trailers', targetLabel: 'Phone Call Click', value: 22 },
          { source: 'focus:Trailers', target: 'out:Unit Deep Dive', sourceLabel: 'Trailers', targetLabel: 'Unit Deep Dive', value: 28 },
          { source: 'focus:Trailers', target: 'out:Catalog Browse', sourceLabel: 'Trailers', targetLabel: 'Catalog Browse', value: 18 },
          { source: 'focus:Other Equipment', target: 'out:Unit Deep Dive', sourceLabel: 'Other Equipment', targetLabel: 'Unit Deep Dive', value: 10 },
          { source: 'focus:Other Equipment', target: 'out:Catalog Browse', sourceLabel: 'Other Equipment', targetLabel: 'Catalog Browse', value: 6 },
          { source: 'focus:General Browse', target: 'out:Price Sheet PDF', sourceLabel: 'General Browse', targetLabel: 'Price Sheet PDF', value: 68 },
          { source: 'focus:General Browse', target: 'out:Phone Call Click', sourceLabel: 'General Browse', targetLabel: 'Phone Call Click', value: 28 },
          { source: 'focus:General Browse', target: 'out:Catalog Browse', sourceLabel: 'General Browse', targetLabel: 'Catalog Browse', value: 50 }
        ]
      : rawLinks;

    const srcColors = {
      'Google': '#0f766e',
      'Direct': '#1e3a5f',
      'Facebook': '#2563eb',
      'Instagram': '#d97706',
      'SR1 Companies': '#c8102e',
      'Bing/Yahoo': '#0284c7',
      'Referral': '#475569'
    };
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
        color = srcColors[label] || '#475569';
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
      height: 440
    };
  }

  function buildLeadPipelineSankeyConfig(leads, usePreview) {
    const items = usePreview
      ? [
          { lead_type: 'availability', location_preference: 'Manchester', status: 'Booked' },
          { lead_type: 'availability', location_preference: 'Manchester', status: 'Booked' },
          { lead_type: 'availability', location_preference: 'Manchester', status: 'Booked' },
          { lead_type: 'availability', location_preference: 'Manchester', status: 'Quoted' },
          { lead_type: 'availability', location_preference: 'Manchester', status: 'Quoted' },
          { lead_type: 'availability', location_preference: 'Manchester', status: 'New' },
          { lead_type: 'availability', location_preference: 'Hermon', status: 'Booked' },
          { lead_type: 'availability', location_preference: 'Hermon', status: 'Booked' },
          { lead_type: 'availability', location_preference: 'Hermon', status: 'Contacted' },
          { lead_type: 'availability', location_preference: 'Hermon', status: 'New' },
          { lead_type: 'reservation', location_preference: 'Manchester', status: 'Booked' },
          { lead_type: 'reservation', location_preference: 'Manchester', status: 'Booked' },
          { lead_type: 'reservation', location_preference: 'Hermon', status: 'Booked' },
          { lead_type: 'reservation', location_preference: 'Hermon', status: 'Quoted' },
          { lead_type: 'contact', location_preference: 'Manchester', status: 'Contacted' },
          { lead_type: 'contact', location_preference: 'Manchester', status: 'Booked' },
          { lead_type: 'contact', location_preference: 'Manchester', status: 'Archived' },
          { lead_type: 'contact', location_preference: 'Hermon', status: 'Contacted' },
          { lead_type: 'contact', location_preference: 'Hermon', status: 'New' },
          { lead_type: 'contact', location_preference: 'Hermon', status: 'Archived' }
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
      const tLabel = typeLabels[(l.lead_type || 'contact').toLowerCase()] || 'General Contact';
      const rawLoc = String(l.location_preference || 'Manchester');
      const branch = rawLoc.toLowerCase().includes('hermon') ? 'Hermon Branch' : 'Manchester Branch';
      const stage = l.status || 'New';

      const tId = `lt:${tLabel}`;
      const bId = `br:${branch}`;
      const sId = `st:${stage}`;

      addNode(tId, tLabel, 0, typeColors[tLabel] || '#475569');
      addNode(bId, branch, 1, branch.startsWith('Hermon') ? '#0f766e' : '#1e3a5f');
      addNode(sId, stage, 2, stageColors[stage] || '#64748b', { sortOrder: stageOrder[stage] ?? 9 });

      addLink(tId, bId);
      addLink(bId, sId);
    }

    const links = Array.from(linkMap.entries()).map(([k, value]) => {
      const [source, target] = k.split('|||');
      return { source, target, value };
    });

    return {
      id: 'lead-pipeline',
      columns: ['Inquiry Source', 'Assigned Branch', 'Pipeline Stage'],
      nodes: Array.from(nodesMap.values()),
      links,
      valueType: 'count',
      unitSingular: 'lead',
      unitPlural: 'leads',
      width: 1040,
      height: 390
    };
  }

  // =========================================================================
  // SUPPORTING SVG CHARTS (Traffic Trend, Rate Histogram, OEM Donut)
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

    // Horizontal grid lines (4 ticks)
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

    // X-axis date labels (5 evenly spaced)
    const labelIdx = new Set([
      0,
      Math.floor((series.length - 1) * 0.25),
      Math.floor((series.length - 1) * 0.5),
      Math.floor((series.length - 1) * 0.75),
      series.length - 1
    ]);
    const xLabels = points
      .filter((_, i) => labelIdx.has(i))
      .map((p) => {
        const shortDate = p.date.slice(5); // MM-DD
        return `<text x="${p.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" class="analytics-axis-label">${escapeHtml(shortDate)}</text>`;
      })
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
      { label: '< $100', test: (r) => r > 0 && r < 100, color: '#0f766e', count: 0, rev: 0 },
      { label: '$100–249', test: (r) => r >= 100 && r < 250, color: '#2563eb', count: 0, rev: 0 },
      { label: '$250–499', test: (r) => r >= 250 && r < 500, color: '#d97706', count: 0, rev: 0 },
      { label: '$500–749', test: (r) => r >= 500 && r < 750, color: '#c8102e', count: 0, rev: 0 },
      { label: '$750+', test: (r) => r >= 750, color: '#7f1d1d', count: 0, rev: 0 },
      { label: 'Call', test: (r) => !r || r <= 0, color: '#64748b', count: 0, rev: 0 }
    ];

    for (const u of equipment) {
      const r = Number(u.daily_rate) || 0;
      const b = brackets.find((br) => br.test(r));
      if (b) {
        b.count += 1;
        b.rev += r;
      }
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
      ...(restCount > 0
        ? [{ label: `Other (${sorted.length - 7} brands)`, count: restCount, avgDaily: 0, color: '#cbd5e1' }]
        : [])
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

  function buildEzrRevenueSankeyConfig(crmAnalytics, metric, usePreview) {
    const isRev = metric !== 'orders';
    const rawLinks =
      !usePreview && crmAnalytics && crmAnalytics.revenueSankey
        ? (isRev ? crmAnalytics.revenueSankey.revenueLinks : crmAnalytics.revenueSankey.orderLinks) || []
        : [];

    const sourceLinks = usePreview
      ? isRev
        ? [
            { source: 'seg:B2B Contractors', target: 'tier:VIP', sourceLabel: 'B2B Contractors', targetLabel: 'VIP', value: 118500 },
            { source: 'seg:B2B Contractors', target: 'tier:Repeat', sourceLabel: 'B2B Contractors', targetLabel: 'Repeat', value: 64200 },
            { source: 'seg:B2B Contractors', target: 'tier:Active', sourceLabel: 'B2B Contractors', targetLabel: 'Active', value: 28900 },
            { source: 'seg:B2B Contractors', target: 'tier:At-Risk', sourceLabel: 'B2B Contractors', targetLabel: 'At-Risk', value: 19400 },
            { source: 'seg:Individual Renters', target: 'tier:Repeat', sourceLabel: 'Individual Renters', targetLabel: 'Repeat', value: 16800 },
            { source: 'seg:Individual Renters', target: 'tier:Active', sourceLabel: 'Individual Renters', targetLabel: 'Active', value: 24500 },
            { source: 'seg:Individual Renters', target: 'tier:Dormant', sourceLabel: 'Individual Renters', targetLabel: 'Dormant', value: 9200 },

            { source: 'tier:VIP', target: 'ord:Completed', sourceLabel: 'VIP', targetLabel: 'Completed', value: 78000 },
            { source: 'tier:VIP', target: 'ord:Rented Out', sourceLabel: 'VIP', targetLabel: 'Rented Out', value: 26500 },
            { source: 'tier:VIP', target: 'ord:Booked', sourceLabel: 'VIP', targetLabel: 'Booked', value: 14000 },
            { source: 'tier:Repeat', target: 'ord:Completed', sourceLabel: 'Repeat', targetLabel: 'Completed', value: 52000 },
            { source: 'tier:Repeat', target: 'ord:Rented Out', sourceLabel: 'Repeat', targetLabel: 'Rented Out', value: 18400 },
            { source: 'tier:Repeat', target: 'ord:Booked', sourceLabel: 'Repeat', targetLabel: 'Booked', value: 10600 },
            { source: 'tier:Active', target: 'ord:Completed', sourceLabel: 'Active', targetLabel: 'Completed', value: 28400 },
            { source: 'tier:Active', target: 'ord:Rented Out', sourceLabel: 'Active', targetLabel: 'Rented Out', value: 16200 },
            { source: 'tier:Active', target: 'ord:Draft', sourceLabel: 'Active', targetLabel: 'Draft', value: 8800 },
            { source: 'tier:At-Risk', target: 'ord:Completed', sourceLabel: 'At-Risk', targetLabel: 'Completed', value: 19400 },
            { source: 'tier:Dormant', target: 'ord:Completed', sourceLabel: 'Dormant', targetLabel: 'Completed', value: 9200 }
          ]
        : [
            { source: 'seg:B2B Contractors', target: 'tier:VIP', sourceLabel: 'B2B Contractors', targetLabel: 'VIP', value: 48 },
            { source: 'seg:B2B Contractors', target: 'tier:Repeat', sourceLabel: 'B2B Contractors', targetLabel: 'Repeat', value: 42 },
            { source: 'seg:B2B Contractors', target: 'tier:Active', sourceLabel: 'B2B Contractors', targetLabel: 'Active', value: 24 },
            { source: 'seg:B2B Contractors', target: 'tier:At-Risk', sourceLabel: 'B2B Contractors', targetLabel: 'At-Risk', value: 15 },
            { source: 'seg:Individual Renters', target: 'tier:Repeat', sourceLabel: 'Individual Renters', targetLabel: 'Repeat', value: 21 },
            { source: 'seg:Individual Renters', target: 'tier:Active', sourceLabel: 'Individual Renters', targetLabel: 'Active', value: 36 },
            { source: 'seg:Individual Renters', target: 'tier:Dormant', sourceLabel: 'Individual Renters', targetLabel: 'Dormant', value: 14 },

            { source: 'tier:VIP', target: 'ord:Completed', sourceLabel: 'VIP', targetLabel: 'Completed', value: 32 },
            { source: 'tier:VIP', target: 'ord:Rented Out', sourceLabel: 'VIP', targetLabel: 'Rented Out', value: 10 },
            { source: 'tier:VIP', target: 'ord:Booked', sourceLabel: 'VIP', targetLabel: 'Booked', value: 6 },
            { source: 'tier:Repeat', target: 'ord:Completed', sourceLabel: 'Repeat', targetLabel: 'Completed', value: 41 },
            { source: 'tier:Repeat', target: 'ord:Rented Out', sourceLabel: 'Repeat', targetLabel: 'Rented Out', value: 14 },
            { source: 'tier:Repeat', target: 'ord:Booked', sourceLabel: 'Repeat', targetLabel: 'Booked', value: 8 },
            { source: 'tier:Active', target: 'ord:Completed', sourceLabel: 'Active', targetLabel: 'Completed', value: 34 },
            { source: 'tier:Active', target: 'ord:Rented Out', sourceLabel: 'Active', targetLabel: 'Rented Out', value: 17 },
            { source: 'tier:Active', target: 'ord:Draft', sourceLabel: 'Active', targetLabel: 'Draft', value: 9 },
            { source: 'tier:At-Risk', target: 'ord:Completed', sourceLabel: 'At-Risk', targetLabel: 'Completed', value: 15 },
            { source: 'tier:Dormant', target: 'ord:Completed', sourceLabel: 'Dormant', targetLabel: 'Completed', value: 14 }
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
    const ordColors = {
      Completed: '#15803d',
      'Rented Out': '#c8102e',
      Booked: '#2563eb',
      Returned: '#0f766e',
      Draft: '#64748b',
      Sold: '#1e3a5f'
    };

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
        color = ordColors[label] || '#64748b';
      }
      nodesMap.set(id, { id, label, col, color, ...(sortOrder !== undefined ? { sortOrder } : {}) });
    };

    const links = sourceLinks.map((l) => {
      ensure(l.source, l.sourceLabel || l.source.split(':').slice(1).join(':'));
      ensure(l.target, l.targetLabel || l.target.split(':').slice(1).join(':'));
      return { source: l.source, target: l.target, value: l.value };
    });

    return {
      id: 'ezr-revenue',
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
  // MAIN ANALYTICS TAB RENDERER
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
    const fleetWeight = state.adminSankeyWeight || 'units';
    const fleetRight = state.adminSankeyRight || 'tier';
    const funnelMode = state.adminFunnelMode || 'journey';
    const catBarMode = state.adminCatBarMode || 'daily';
    const demandSubTab = state.adminDemandSubTab || 'units';
    const usePreview = Boolean(state.adminAnalyticsPreview);
    const ezrMetric = state.adminEzrSankeyMetric || 'revenue';
    const useEzrPreview = Boolean(state.adminEzrPreview);

    // Core Fleet Economics (Live from all 262 units)
    const totalUnits = equipment.length;
    const availUnits = equipment.filter((u) => normalizeUnitStatus(u.status) === 'Available').length;
    const onRentUnits = equipment.filter((u) => normalizeUnitStatus(u.status) === 'On Rent').length;
    const maintUnits = equipment.filter((u) => normalizeUnitStatus(u.status) === 'Maintenance').length;
    const activeFleet = Math.max(1, totalUnits - equipment.filter((u) => ['Sold', 'Unavailable'].includes(normalizeUnitStatus(u.status))).length);
    const utilizationPct = ((onRentUnits / activeFleet) * 100).toFixed(1);

    const dailyRates = equipment.map((u) => Number(u.daily_rate)).filter((n) => Number.isFinite(n) && n > 0);
    const weekendRates = equipment.map((u) => Number(u.weekend_rate)).filter((n) => Number.isFinite(n) && n > 0);
    const weeklyRates = equipment.map((u) => Number(u.weekly_rate)).filter((n) => Number.isFinite(n) && n > 0);
    const monthlyRates = equipment.map((u) => Number(u.monthly_rate)).filter((n) => Number.isFinite(n) && n > 0);

    const totalDailyCap = dailyRates.reduce((a, b) => a + b, 0);
    const totalWeeklyCap = weeklyRates.reduce((a, b) => a + b, 0);
    const totalMonthlyCap = monthlyRates.reduce((a, b) => a + b, 0);
    const avgDaily = dailyRates.length ? totalDailyCap / dailyRates.length : 0;
    const medDaily = median(dailyRates);
    const avgWeekend = weekendRates.length ? weekendRates.reduce((a, b) => a + b, 0) / weekendRates.length : 0;
    const avgWeekly = weeklyRates.length ? totalWeeklyCap / weeklyRates.length : 0;
    const avgMonthly = monthlyRates.length ? totalMonthlyCap / monthlyRates.length : 0;

    // Live Telemetry Summary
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
    const pagesPerSession = summary.uniqueSessions ? (summary.pageviews / summary.uniqueSessions).toFixed(1) : '0.0';

    // Lead Funnel Summary
    const totalLeads = leads.length;
    const bookedLeads = leads.filter((l) => l.status === 'Booked').length;
    const newLeads = leads.filter((l) => l.status === 'New').length;
    const leadConvPct = totalLeads ? ((bookedLeads / totalLeads) * 100).toFixed(0) : '0';

    // Sankey #1: Fleet Architecture & Revenue Capacity (always live)
    const fleetSankeyCfg = buildFleetSankeyConfig(equipment, fleetWeight, fleetRight, normalizeUnitStatus);
    const fleetSankeyHtml = renderSankeySvg(fleetSankeyCfg, escapeHtml);

    // Sankey #2: Customer Journey or Lead Pipeline
    const hasLiveJourney = Boolean(analyticsData && analyticsData.journeySankey && analyticsData.journeySankey.sessions > 0);
    const hasLiveLeads = leads.length > 0;
    const funnelHasLiveData = funnelMode === 'journey' ? hasLiveJourney : hasLiveLeads;
    const showPreviewFunnel = !funnelHasLiveData && usePreview;

    let funnelSankeyHtml = '';
    if (funnelHasLiveData || showPreviewFunnel) {
      const funnelCfg =
        funnelMode === 'journey'
          ? buildJourneySankeyConfig(analyticsData, showPreviewFunnel)
          : buildLeadPipelineSankeyConfig(leads, showPreviewFunnel);
      funnelSankeyHtml = renderSankeySvg(funnelCfg, escapeHtml);
    } else {
      funnelSankeyHtml = `
        <div class="analytics-live-empty">
          <div class="analytics-live-empty-title">
            ${funnelMode === 'journey' ? 'First-Party Visitor Telemetry Is Active' : 'Lead Pipeline Tracking Is Ready'}
          </div>
          <p class="analytics-live-empty-desc">
            ${
              funnelMode === 'journey'
                ? 'Every visit, homepage category click, unit view, phone tap, and price sheet download on merbuild.com is now automatically logged into D1 to populate this 4-stage Conversion Sankey.'
                : 'Once customer inquiries arrive through Check Availability, Reservation, or Contact forms, this Sankey will map Inquiry Type → Branch → Booked status automatically.'
            }
          </p>
          <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" id="analytics-toggle-preview-btn">
            Preview Interactive Sample Sankey
          </button>
        </div>
      `;
    }

    // Sankey #3: EZRentOut Revenue & Customer Retention (synced read-only CRM orders)
    const crmData = (analyticsData && analyticsData.crm) || (state.adminCrm && state.adminCrm.analytics) || null;
    const crmSummary = (crmData && crmData.summary) || {
      totalAccounts: 0,
      totalOrders: 0,
      activeOrders: 0,
      totalRevenue: 0,
      activeRevenue: 0,
      openBalance: 0,
      repeatRatePct: 0,
      atRiskOrDormant: 0
    };
    const ezrHasLiveOrders = Boolean(
      crmData &&
        crmData.revenueSankey &&
        ((crmData.revenueSankey.revenueLinks && crmData.revenueSankey.revenueLinks.length > 0) ||
          (crmData.revenueSankey.orderLinks && crmData.revenueSankey.orderLinks.length > 0))
    );
    const showEzrPreview = !ezrHasLiveOrders && useEzrPreview;
    let ezrSankeyHtml = '';
    if (ezrHasLiveOrders || showEzrPreview) {
      const ezrCfg = buildEzrRevenueSankeyConfig(crmData, ezrMetric, showEzrPreview);
      ezrSankeyHtml = renderSankeySvg(ezrCfg, escapeHtml);
    } else {
      ezrSankeyHtml = `
        <div class="analytics-live-empty">
          <div class="analytics-live-empty-title">EZRentOut Revenue &amp; Customer Retention Sankey Ready</div>
          <p class="analytics-live-empty-desc">
            Once your read-only EZRentOut Cloudflare Secrets are configured and synced in the <strong>CRM</strong> tab, this diagram automatically traces real rental revenue and order volume from <strong>B2B vs. Individual Accounts → Retention Tier (VIP / Repeat / Active / At-Risk / Dormant) → Order Status</strong>.
          </p>
          <div class="admin-btn-group" style="justify-content:center;">
            <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" data-jump-tab="crm">Open CRM Sync Setup →</button>
            <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" id="analytics-ezr-preview-btn">Preview Sample Revenue Sankey</button>
          </div>
        </div>
      `;
    }

    // Category Leaderboard
    const catMap = new Map();
    for (const u of equipment) {
      const c = u.category || 'Miscellaneous Items';
      const entry = catMap.get(c) || { category: c, count: 0, dailyCap: 0, priced: 0, onRent: 0 };
      entry.count += 1;
      const r = Number(u.daily_rate) || 0;
      if (r > 0) {
        entry.dailyCap += r;
        entry.priced += 1;
      }
      if (normalizeUnitStatus(u.status) === 'On Rent') entry.onRent += 1;
      catMap.set(c, entry);
    }
    const rankedCats = Array.from(catMap.values())
      .sort((a, b) => (catBarMode === 'daily' ? b.dailyCap - a.dailyCap : b.count - a.count))
      .slice(0, 12);
    const maxCatMetric = Math.max(1, ...rankedCats.map((c) => (catBarMode === 'daily' ? c.dailyCap : c.count)));

    const catBarsHtml = rankedCats
      .map((c) => {
        const val = catBarMode === 'daily' ? c.dailyCap : c.count;
        const pct = Math.max(3, (val / maxCatMetric) * 100);
        const segColor = SEGMENT_COLORS[getEquipmentSegment(c.category)] || '#c8102e';
        const avg = c.priced ? Math.round(c.dailyCap / c.priced) : 0;
        return `
          <button type="button" class="analytics-hbar-row" data-jump-category="${escapeHtml(c.category)}" title="Filter Equipment & Rates by ${escapeHtml(c.category)}">
            <div class="analytics-hbar-head">
              <span class="analytics-hbar-name">${escapeHtml(c.category)}</span>
              <span class="analytics-hbar-val">
                ${catBarMode === 'daily' ? `<strong>${fmtCompactMoney(c.dailyCap)}/d</strong> · ${c.count} units` : `<strong>${c.count} units</strong> · avg $${avg}/d`}
              </span>
            </div>
            <div class="analytics-hbar-track">
              <div class="analytics-hbar-fill" style="width:${pct.toFixed(1)}%;background:${segColor};"></div>
            </div>
          </button>
        `;
      })
      .join('');

    // Catalog Readiness Health Metrics
    const pricedDailyCount = dailyRates.length;
    const pricedWeeklyCount = weeklyRates.length;
    const withPhotoCount = equipment.filter((u) => u.image_url && !String(u.image_url).includes('cta1.svg')).length;
    const withSpecsCount = equipment.filter((u) => (u.summary_specs || '').trim().length > 6 || (u.horsepower || '').trim().length > 0 || (u.weight || '').trim().length > 0).length;
    const customTilesCount = categories.filter((c) => getCategoryTileImageInfo(c).isCustom).length;

    const healthItems = [
      { label: 'Daily Rates Configured', have: pricedDailyCount, total: totalUnits, action: 'inventory', actionLabel: 'Review Rates' },
      { label: 'Weekly Rates Configured', have: pricedWeeklyCount, total: totalUnits, action: 'inventory', actionLabel: 'Review Rates' },
      { label: 'Equipment Photos Attached', have: withPhotoCount, total: totalUnits, action: 'inventory', actionLabel: 'Manage Units' },
      { label: 'Technical Specs Populated', have: withSpecsCount, total: totalUnits, action: 'inventory', actionLabel: 'Update Specs' },
      { label: 'Custom Homepage Category Photos', have: customTilesCount, total: categories.length, action: 'tiles', actionLabel: 'Homepage Photos' }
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

    // Demand Signals Sub-Table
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
        : `<div class="analytics-demand-empty">No unit detail views logged in this period yet. Views are recorded automatically as visitors browse machines.</div>`;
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
        : `<div class="analytics-demand-empty">No homepage category button clicks recorded in this period yet.</div>`;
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
        : `<div class="analytics-demand-empty">No search terms logged in this period yet.</div>`;
    }

    const totalDevSessions = devices.reduce((a, b) => a + b.sessions, 0) || 1;
    const deviceChipsHtml = devices.length
      ? devices
          .map((d) => `<span class="analytics-mini-pill">${escapeHtml(d.device)}: <strong>${Math.round((d.sessions / totalDevSessions) * 100)}%</strong> (${d.sessions})</span>`)
          .join('')
      : `<span class="analytics-mini-pill">Device breakdown populates on first visit</span>`;

    const refChipsHtml = referrers.length
      ? referrers
          .slice(0, 5)
          .map((r) => `<span class="analytics-mini-pill">${escapeHtml(r.source)}: <strong>${r.sessions}</strong></span>`)
          .join('')
      : `<span class="analytics-mini-pill">Sources: Direct · Google · Social</span>`;

    const rangeLabels = { '7d': 'Last 7 Days', '30d': 'Last 30 Days', '90d': 'Last 90 Days', 'all': 'All Time' };

    return `
      <div class="analytics-workspace">
        <!-- ANALYTICS CONTROL HEADER -->
        <div class="analytics-control-bar">
          <div>
            <h2 class="analytics-section-title">Fleet Economics, Traffic &amp; Conversion Analytics</h2>
            <div class="analytics-section-sub">
              Live Cloudflare D1 data across ${totalUnits} rental units, ${totalLeads} leads &amp; first-party site telemetry (${escapeHtml(rangeLabels[range] || 'Last 30 Days')})
            </div>
          </div>
          <div class="analytics-control-actions">
            <div class="analytics-segmented" role="group" aria-label="Analytics timeframe">
              ${['7d', '30d', '90d', 'all']
                .map(
                  (r) => `
                  <button type="button" class="analytics-seg-btn ${range === r ? 'active' : ''}" data-analytics-range="${r}">
                    ${r === 'all' ? 'All Time' : r.toUpperCase()}
                  </button>
                `
                )
                .join('')}
            </div>
            <button type="button" class="admin-btn admin-btn--sm" id="analytics-export-csv-btn">⬇ Export Report CSV</button>
          </div>
        </div>

        <!-- 6 EXECUTIVE METRICS -->
        <div class="analytics-kpi-strip">
          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Daily Fleet Capacity</span>
            <strong class="analytics-kpi-val">${fmtCompactMoney(totalDailyCap)}<small>/day</small></strong>
            <span class="analytics-kpi-sub">Wk ${fmtCompactMoney(totalWeeklyCap)} · Mo ${fmtCompactMoney(totalMonthlyCap)}</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Fleet Utilization</span>
            <strong class="analytics-kpi-val">${utilizationPct}<small>%</small></strong>
            <span class="analytics-kpi-sub">${onRentUnits} on rent · ${availUnits} avail · ${maintUnits} maint</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Average Daily Rate</span>
            <strong class="analytics-kpi-val">${fmtCompactMoney(avgDaily)}</strong>
            <span class="analytics-kpi-sub">Median ${fmtCompactMoney(medDaily)} · ${pricedDailyCount}/${totalUnits} priced</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Site Sessions (${range.toUpperCase()})</span>
            <strong class="analytics-kpi-val">${summary.uniqueSessions.toLocaleString('en-US')}</strong>
            <span class="analytics-kpi-sub">${summary.pageviews.toLocaleString('en-US')} views · ${pagesPerSession} pgs/visit</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">High-Intent Actions</span>
            <strong class="analytics-kpi-val">${summary.highIntentActions.toLocaleString('en-US')}</strong>
            <span class="analytics-kpi-sub">${summary.phoneClicks} calls · ${summary.priceSheetClicks} PDFs · ${summary.unitViews} unit views</span>
          </div>

          <div class="analytics-kpi">
            <span class="analytics-kpi-label">Lead Conversion</span>
            <strong class="analytics-kpi-val">${leadConvPct}<small>%</small></strong>
            <span class="analytics-kpi-sub">${bookedLeads} booked / ${totalLeads} leads · ${newLeads} new</span>
          </div>
        </div>

        <!-- SANKEY DIAGRAM 1: FLEET ARCHITECTURE & REVENUE CAPACITY -->
        <section class="admin-card analytics-card">
          <div class="analytics-card-head">
            <div>
              <h3>Fleet Architecture &amp; Revenue Flow Sankey</h3>
              <p class="analytics-card-sub">
                Live breakdown of all ${totalUnits} rental machines from Operational Segment → Category → ${
                  fleetRight === 'status' ? 'Fleet Status' : fleetRight === 'make' ? 'Top Manufacturers' : 'Daily Rate Tier'
                }. Hover ribbons to inspect share; click any category node to open it in Inventory.
              </p>
            </div>
            <div class="analytics-card-controls">
              <div class="analytics-segmented" role="group" aria-label="Sankey flow weight">
                <button type="button" class="analytics-seg-btn ${fleetWeight === 'units' ? 'active' : ''}" data-sankey-weight="units">Units</button>
                <button type="button" class="analytics-seg-btn ${fleetWeight === 'daily' ? 'active' : ''}" data-sankey-weight="daily">Daily $</button>
                <button type="button" class="analytics-seg-btn ${fleetWeight === 'monthly' ? 'active' : ''}" data-sankey-weight="monthly">Monthly $</button>
              </div>
              <select id="analytics-sankey-right" class="admin-select analytics-select-sm" aria-label="Right column dimension">
                <option value="tier" ${fleetRight === 'tier' ? 'selected' : ''}>By Daily Rate Tier</option>
                <option value="status" ${fleetRight === 'status' ? 'selected' : ''}>By Fleet Status</option>
                <option value="make" ${fleetRight === 'make' ? 'selected' : ''}>By Top Manufacturers</option>
              </select>
              <button type="button" class="admin-btn admin-btn--sm" data-download-svg="fleet-architecture">Export SVG</button>
            </div>
          </div>
          <div class="analytics-card-body analytics-sankey-body">
            ${fleetSankeyHtml}
          </div>
        </section>

        <!-- SANKEY DIAGRAM 2: VISITOR CONVERSION JOURNEY & LEAD PIPELINE -->
        <section class="admin-card analytics-card">
          <div class="analytics-card-head">
            <div>
              <div class="analytics-title-inline">
                <h3>Customer Journey &amp; Conversion Funnel Sankey</h3>
                ${
                  showPreviewFunnel
                    ? `<span class="analytics-preview-badge">Sample Preview — Not Live Data</span>`
                    : funnelHasLiveData
                      ? `<span class="analytics-live-badge">Live D1 Data</span>`
                      : `<span class="analytics-live-badge">Telemetry Active</span>`
                }
              </div>
              <p class="analytics-card-sub">
                ${
                  funnelMode === 'journey'
                    ? 'Traces real visitor sessions from Traffic Source → Entry Page → Equipment Category Interest → High-Intent Conversion Action.'
                    : 'Traces incoming customer leads from Inquiry Type → Preferred Branch (Manchester vs Hermon) → Deal Pipeline Stage.'
                }
              </p>
            </div>
            <div class="analytics-card-controls">
              <div class="analytics-segmented" role="group" aria-label="Funnel Sankey mode">
                <button type="button" class="analytics-seg-btn ${funnelMode === 'journey' ? 'active' : ''}" data-funnel-mode="journey">Visitor Journey (4-Stage)</button>
                <button type="button" class="analytics-seg-btn ${funnelMode === 'leads' ? 'active' : ''}" data-funnel-mode="leads">Lead Pipeline (3-Stage)</button>
              </div>
              ${
                !funnelHasLiveData
                  ? `<button type="button" class="admin-btn admin-btn--sm" id="analytics-header-preview-btn">${usePreview ? 'Exit Preview' : 'Sample Preview'}</button>`
                  : ''
              }
              ${
                funnelHasLiveData || showPreviewFunnel
                  ? `<button type="button" class="admin-btn admin-btn--sm" data-download-svg="${funnelMode === 'journey' ? 'visitor-journey' : 'lead-pipeline'}">Export SVG</button>`
                  : ''
              }
            </div>
          </div>
          <div class="analytics-card-body analytics-sankey-body">
            ${funnelSankeyHtml}
          </div>
        </section>

        <!-- SANKEY DIAGRAM 3: EZRENTOUT REVENUE & CUSTOMER RETENTION -->
        <section class="admin-card analytics-card">
          <div class="analytics-card-head">
            <div>
              <div class="analytics-title-inline">
                <h3>EZRentOut Revenue &amp; Customer Retention Sankey</h3>
                ${
                  showEzrPreview
                    ? `<span class="analytics-preview-badge">Sample Preview — Not Live Data</span>`
                    : ezrHasLiveOrders
                      ? `<span class="analytics-live-badge">Live EZRentOut Sync</span>`
                      : `<span class="analytics-mini-pill">Awaiting EZRentOut Sync</span>`
                }
              </div>
              <p class="analytics-card-sub">
                Traces synced EZRentOut rental orders from B2B vs. Individual Segment → Customer Retention Tier → Order Status.
              </p>
            </div>
            <div class="analytics-card-controls">
              <div class="analytics-segmented" role="group" aria-label="EZRentOut Sankey metric">
                <button type="button" class="analytics-seg-btn ${ezrMetric === 'revenue' ? 'active' : ''}" data-ezr-metric="revenue">Rental Revenue ($)</button>
                <button type="button" class="analytics-seg-btn ${ezrMetric === 'orders' ? 'active' : ''}" data-ezr-metric="orders">Order Volume</button>
              </div>
              ${
                !ezrHasLiveOrders
                  ? `<button type="button" class="admin-btn admin-btn--sm" id="analytics-ezr-header-preview-btn">${useEzrPreview ? 'Exit Preview' : 'Sample Preview'}</button>`
                  : ''
              }
              ${
                ezrHasLiveOrders || showEzrPreview
                  ? `<button type="button" class="admin-btn admin-btn--sm" data-download-svg="ezr-revenue">Export SVG</button>`
                  : ''
              }
            </div>
          </div>
          <div class="analytics-card-body analytics-sankey-body">
            ${ezrSankeyHtml}
            ${
              ezrHasLiveOrders
                ? `
                <div class="analytics-branch-calls-strip" style="margin-top:14px;">
                  <div>
                    <span class="analytics-mini-k">Synced Rental Revenue</span>
                    <strong>${fmtCompactMoney(crmSummary.totalRevenue)}</strong>
                  </div>
                  <div>
                    <span class="analytics-mini-k">Active Rentals (${crmSummary.activeOrders})</span>
                    <strong>${fmtCompactMoney(crmSummary.activeRevenue)}</strong>
                  </div>
                  <div>
                    <span class="analytics-mini-k">Repeat Customer Rate</span>
                    <strong>${crmSummary.repeatRatePct}%</strong>
                  </div>
                  <div>
                    <span class="analytics-mini-k">Open A/R Balance</span>
                    <strong style="color:${crmSummary.openBalance > 0 ? '#b91c1c' : '#0f172a'};">${fmtCompactMoney(crmSummary.openBalance)}</strong>
                  </div>
                </div>
              `
                : ''
            }
          </div>
        </section>

        <!-- TWO-COLUMN ROW 1: DAILY TRAFFIC TREND & CATEGORY LEADERBOARD -->
        <div class="analytics-grid-2">
          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Daily Site Traffic &amp; High-Intent Trend</h3>
                <p class="analytics-card-sub">Pageviews (navy area) vs. High-Intent Actions (red bars)</p>
              </div>
              <div class="analytics-legend-inline">
                <span><i style="background:#1e3a5f;"></i> Pageviews</span>
                <span><i style="background:#c8102e;"></i> Intent Actions</span>
              </div>
            </div>
            <div class="analytics-card-body">
              ${renderTrafficTrendSvg(analyticsData && analyticsData.dailySeries, escapeHtml)}
              <div class="analytics-branch-calls-strip">
                <div>
                  <span class="analytics-mini-k">Manchester Calls (207.621.2160)</span>
                  <strong>${summary.manchesterCalls}</strong>
                </div>
                <div>
                  <span class="analytics-mini-k">Hermon Calls (207.605.0320)</span>
                  <strong>${summary.hermonCalls}</strong>
                </div>
                <div>
                  <span class="analytics-mini-k">Price Sheet Clicks</span>
                  <strong>${summary.priceSheetClicks}</strong>
                </div>
                <div>
                  <span class="analytics-mini-k">Site Searches</span>
                  <strong>${summary.searches}</strong>
                </div>
              </div>
            </div>
          </section>

          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Top Categories by Fleet Economics</h3>
                <p class="analytics-card-sub">Click any category row to filter Equipment &amp; Rates</p>
              </div>
              <div class="analytics-segmented" role="group" aria-label="Category ranking metric">
                <button type="button" class="analytics-seg-btn ${catBarMode === 'daily' ? 'active' : ''}" data-catbar-mode="daily">Daily $</button>
                <button type="button" class="analytics-seg-btn ${catBarMode === 'units' ? 'active' : ''}" data-catbar-mode="units">Units</button>
              </div>
            </div>
            <div class="analytics-card-body">
              <div class="analytics-hbar-list">${catBarsHtml}</div>
            </div>
          </section>
        </div>

        <!-- TWO-COLUMN ROW 2: RATE DISTRIBUTION & OEM MIX -->
        <div class="analytics-grid-2">
          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Daily Rate Architecture &amp; Pricing Tiers</h3>
                <p class="analytics-card-sub">Fleet unit distribution across daily rental brackets</p>
              </div>
            </div>
            <div class="analytics-card-body">
              ${renderRateHistogramSvg(equipment, escapeHtml)}
              <div class="analytics-branch-calls-strip">
                <div>
                  <span class="analytics-mini-k">Avg Daily</span>
                  <strong>${fmtCompactMoney(avgDaily)}</strong>
                </div>
                <div>
                  <span class="analytics-mini-k">Avg Weekend</span>
                  <strong>${fmtCompactMoney(avgWeekend)}</strong>
                </div>
                <div>
                  <span class="analytics-mini-k">Avg Weekly</span>
                  <strong>${fmtCompactMoney(avgWeekly)}</strong>
                </div>
                <div>
                  <span class="analytics-mini-k">Avg Monthly</span>
                  <strong>${fmtCompactMoney(avgMonthly)}</strong>
                </div>
              </div>
            </div>
          </section>

          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Manufacturer (OEM) Concentration</h3>
                <p class="analytics-card-sub">Fleet unit share &amp; average daily rate by brand</p>
              </div>
            </div>
            <div class="analytics-card-body">
              ${renderBrandDonutAndList(equipment, escapeHtml)}
            </div>
          </section>
        </div>

        <!-- TWO-COLUMN ROW 3: VISITOR DEMAND SIGNALS & CATALOG READINESS -->
        <div class="analytics-grid-2">
          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Visitor Demand Signals</h3>
                <p class="analytics-card-sub">What customers are clicking, viewing &amp; searching</p>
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
                  <span class="analytics-pills-label">Traffic Sources:</span>
                  ${refChipsHtml}
                </div>
                <div class="analytics-pills-row">
                  <span class="analytics-pills-label">Devices:</span>
                  ${deviceChipsHtml}
                </div>
              </div>
            </div>
          </section>

          <section class="admin-card analytics-card">
            <div class="analytics-card-head analytics-card-head--compact">
              <div>
                <h3>Catalog &amp; Merchandising Health</h3>
                <p class="analytics-card-sub">Completeness audit across all ${totalUnits} units &amp; ${categories.length} homepage buttons</p>
              </div>
            </div>
            <div class="analytics-card-body">
              <div class="analytics-health-list">${healthHtml}</div>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // INTERACTIVITY & EVENT BINDING (Strict CSP — Zero Inline Handlers)
  // =========================================================================
  function bindSankeyInteractions(root, onCategoryJump) {
    document.querySelectorAll('[data-sankey-root]').forEach((stage) => {
      const id = stage.getAttribute('data-sankey-root');
      const svg = stage.querySelector('svg');
      const tooltip = stage.querySelector(`[data-sankey-tooltip="${id}"]`);
      if (!svg || !tooltip) return;

      const allLinks = Array.from(svg.querySelectorAll('[data-sankey-link]'));
      const allNodes = Array.from(svg.querySelectorAll('[data-sankey-node]'));

      const clearHighlights = () => {
        allLinks.forEach((el) => {
          el.classList.remove('is-active', 'is-dimmed');
        });
        allNodes.forEach((el) => {
          el.classList.remove('is-active', 'is-dimmed');
        });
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

  function exportAnalyticsReportCsv(equipment, analyticsData, normalizeUnitStatus) {
    const catMap = new Map();
    for (const u of equipment) {
      const c = u.category || 'Miscellaneous Items';
      const entry = catMap.get(c) || {
        segment: getEquipmentSegment(c),
        category: c,
        units: 0,
        available: 0,
        on_rent: 0,
        maintenance: 0,
        daily_capacity: 0,
        weekly_capacity: 0,
        monthly_capacity: 0,
        priced_units: 0
      };
      entry.units += 1;
      const st = normalizeUnitStatus(u.status);
      if (st === 'Available') entry.available += 1;
      if (st === 'On Rent') entry.on_rent += 1;
      if (st === 'Maintenance') entry.maintenance += 1;
      const d = Number(u.daily_rate) || 0;
      const w = Number(u.weekly_rate) || 0;
      const m = Number(u.monthly_rate) || 0;
      if (d > 0) {
        entry.daily_capacity += d;
        entry.priced_units += 1;
      }
      if (w > 0) entry.weekly_capacity += w;
      if (m > 0) entry.monthly_capacity += m;
      catMap.set(c, entry);
    }

    const headers = [
      'segment', 'category', 'units', 'available', 'on_rent', 'maintenance',
      'avg_daily_rate', 'daily_capacity', 'weekly_capacity', 'monthly_capacity'
    ];
    const rows = [headers.join(',')];
    for (const item of Array.from(catMap.values()).sort((a, b) => b.daily_capacity - a.daily_capacity)) {
      const avgDaily = item.priced_units ? (item.daily_capacity / item.priced_units).toFixed(2) : '0.00';
      const vals = [
        item.segment,
        item.category,
        item.units,
        item.available,
        item.on_rent,
        item.maintenance,
        avgDaily,
        item.daily_capacity.toFixed(2),
        item.weekly_capacity.toFixed(2),
        item.monthly_capacity.toFixed(2)
      ];
      rows.push(vals.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    }

    if (analyticsData && analyticsData.summary) {
      const s = analyticsData.summary;
      rows.push('');
      rows.push(`"SITE_TELEMETRY_RANGE","${analyticsData.range}"`);
      rows.push(`"UNIQUE_SESSIONS","${s.uniqueSessions}"`);
      rows.push(`"PAGEVIEWS","${s.pageviews}"`);
      rows.push(`"UNIT_VIEWS","${s.unitViews}"`);
      rows.push(`"CATEGORY_CLICKS","${s.categoryClicks}"`);
      rows.push(`"PHONE_CLICKS_MANCHESTER","${s.manchesterCalls}"`);
      rows.push(`"PHONE_CLICKS_HERMON","${s.hermonCalls}"`);
      rows.push(`"PRICE_SHEET_CLICKS","${s.priceSheetClicks}"`);
      rows.push(`"LEAD_SUBMITS","${s.leadSubmits}"`);
    }

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mer-analytics-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function bindAnalyticsEvents(root, ctx) {
    const { state, rerender, onRangeChange, onJumpCategory, onJumpTab, showToast, equipment, analyticsData, normalizeUnitStatus } = ctx;

    bindSankeyInteractions(root, (cat) => {
      if (onJumpCategory) onJumpCategory(cat);
    });

    // Range switcher
    document.querySelectorAll('[data-analytics-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextRange = btn.getAttribute('data-analytics-range');
        if (nextRange && nextRange !== state.adminAnalyticsRange) {
          state.adminAnalyticsRange = nextRange;
          if (onRangeChange) onRangeChange(nextRange);
        }
      });
    });

    // Fleet Sankey controls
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

    // Funnel Sankey controls
    document.querySelectorAll('[data-funnel-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminFunnelMode = btn.getAttribute('data-funnel-mode');
        rerender();
      });
    });

    ['analytics-toggle-preview-btn', 'analytics-header-preview-btn'].forEach((btnId) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener('click', () => {
          state.adminAnalyticsPreview = !state.adminAnalyticsPreview;
          rerender();
        });
      }
    });

    // EZRentOut Revenue & Retention Sankey controls
    document.querySelectorAll('[data-ezr-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminEzrSankeyMetric = btn.getAttribute('data-ezr-metric');
        rerender();
      });
    });

    ['analytics-ezr-preview-btn', 'analytics-ezr-header-preview-btn'].forEach((btnId) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener('click', () => {
          state.adminEzrPreview = !state.adminEzrPreview;
          rerender();
        });
      }
    });

    // Category leaderboard toggle & click-to-jump
    document.querySelectorAll('[data-catbar-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminCatBarMode = btn.getAttribute('data-catbar-mode');
        rerender();
      });
    });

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

    // CSV report export
    const csvBtn = document.getElementById('analytics-export-csv-btn');
    if (csvBtn) {
      csvBtn.addEventListener('click', () => {
        exportAnalyticsReportCsv(equipment, analyticsData, normalizeUnitStatus);
        if (showToast) showToast('Analytics report exported to CSV.');
      });
    }

    // Trend chart hover tooltip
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
          t3.textContent = `${act} high-intent actions`;
          tip.append(t1, t2, t3);
          tip.hidden = false;

          const rect = trendStage.getBoundingClientRect();
          let left = evt.clientX - rect.left + 12;
          let top = evt.clientY - rect.top - 12;
          const tw = tip.offsetWidth || 180;
          if (left + tw > rect.width - 8) left = Math.max(8, evt.clientX - rect.left - tw - 12);
          if (top < 6) top = 6;
          tip.style.left = `${left}px`;
          tip.style.top = `${top}px`;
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
