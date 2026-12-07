/**
 * Maine Equipment Rentals — Admin Portal CRM & Strictly Read-Only EZRentOut Sync UI
 * Zero external dependencies, 100% strict-CSP compliant (no inline event handlers).
 * Exposes `window.MERAdminCRM`.
 */
(function () {
  'use strict';

  const DEAL_STAGES = [
    { key: 'New Lead', color: '#c8102e', bg: '#fef2f2' },
    { key: 'Qualified', color: '#0284c7', bg: '#f0f9ff' },
    { key: 'Quoted', color: '#2563eb', bg: '#eff6ff' },
    { key: 'Negotiating', color: '#d97706', bg: '#fffbeb' },
    { key: 'Booked / Won', color: '#15803d', bg: '#f0fdf4' },
    { key: 'Lost', color: '#64748b', bg: '#f8fafc' }
  ];

  const TIER_META = {
    VIP: { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
    Repeat: { bg: '#dcfce7', color: '#166534', border: '#86efac' },
    Active: { bg: '#dbeafe', color: '#1e40af', border: '#93c5fd' },
    'At-Risk': { bg: '#ffedd5', color: '#9a3412', border: '#fdba74' },
    Dormant: { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
    Prospect: { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' }
  };

  function fmtCurrency(val) {
    const n = Number(val) || 0;
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  function fmtCurrencyExact(val) {
    const n = Number(val) || 0;
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtRelTime(iso) {
    if (!iso) return 'Never';
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return String(iso);
    const diffMin = Math.round((Date.now() - ms) / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ${diffMin % 60}m ago`;
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function isOverdue(dueDate, status) {
    if (status === 'Completed' || !dueDate) return false;
    const today = new Date().toISOString().slice(0, 10);
    return String(dueDate).slice(0, 10) < today;
  }

  function renderTierPill(tier, escapeHtml) {
    const t = tier || 'Prospect';
    const m = TIER_META[t] || TIER_META.Prospect;
    return `<span class="crm-tier-pill" style="background:${m.bg};color:${m.color};border-color:${m.border};">${escapeHtml(t)}</span>`;
  }

  function renderOrderStatusPill(status, escapeHtml) {
    const s = String(status || 'Draft');
    const cls = s.toLowerCase().replace(/[^a-z]+/g, '-');
    return `<span class="crm-ord-pill crm-ord-pill--${escapeHtml(cls)}">${escapeHtml(s)}</span>`;
  }

  // =========================================================================
  // CHUNKED READ-ONLY EZRENTOUT SYNC ORCHESTRATOR
  // =========================================================================
  async function runChunkedEzrSync(ctx, { triggerType = 'manual', onProgress } = {}) {
    const { adminFetch, state } = ctx;
    const steps = [
      { resource: 'locations', label: 'Locations & Yards' },
      { resource: 'groups', label: 'Equipment Groups' },
      { resource: 'members', label: 'Staff Reps' },
      { resource: 'assets', label: 'Fixed Assets & Live Status' },
      { resource: 'businesses', label: 'B2B Businesses' },
      { resource: 'contacts', label: 'Business Contacts' },
      { resource: 'customers', label: 'Individual Customers' },
      { resource: 'orders', label: 'Rental Orders & Weekly History' },
      { resource: 'services', label: 'Maintenance & Service Tickets' }
    ];

    const counts = {
      locations: 0,
      groups: 0,
      members: 0,
      assets: 0,
      businesses: 0,
      contacts: 0,
      customers: 0,
      orders: 0,
      services: 0
    };
    let rateLimitRemaining = '';
    const warnings = [];

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      let page = 1;
      let done = false;
      let guard = 0;

      while (!done && guard < 20) {
        guard += 1;
        if (onProgress) {
          onProgress({
            stepIndex: i + 1,
            totalSteps: steps.length + 1,
            label: `Pulling ${step.label} (page ${page}${counts[step.resource] ? ` · ${counts[step.resource]} synced` : ''})…`,
            pct: Math.min(92, Math.round(((i + Math.min(0.85, guard * 0.12)) / (steps.length + 1)) * 100))
          });
        }

        const res = await adminFetch('/api/admin/crm/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resource: step.resource,
            startPage: page,
            maxPages: 4,
            triggerType
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          return {
            ok: false,
            error: data.error || `Failed while pulling ${step.label} from EZRentOut.`,
            counts
          };
        }

        counts[step.resource] = (counts[step.resource] || 0) + (Number(data.syncedCount) || 0);
        if (data.rateRemaining) rateLimitRemaining = data.rateRemaining;
        if (data.warning) warnings.push(data.warning);

        if (data.done || !data.nextPage) {
          done = true;
        } else {
          page = data.nextPage;
        }
      }
    }

    if (onProgress) {
      onProgress({
        stepIndex: steps.length + 1,
        totalSteps: steps.length + 1,
        label: 'Reconciling customer lifetime value, tiers & live fleet status…',
        pct: 95
      });
    }

    const finRes = await adminFetch('/api/admin/crm/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resource: 'finalize',
        triggerType,
        applyFleetStatus: state.adminCrmApplyFleet !== false,
        rateLimitRemaining,
        counts
      })
    });
    const finData = await finRes.json().catch(() => ({}));
    if (!finRes.ok || !finData.ok) {
      return {
        ok: false,
        error: finData.error || 'Failed to finalize CRM reconciliation.',
        counts
      };
    }

    return {
      ok: true,
      counts,
      fleetUpdatedCount: finData.fleetUpdatedCount || 0,
      finishedAt: finData.finishedAt,
      rateLimitRemaining,
      warnings
    };
  }

  // =========================================================================
  // MAIN CRM TAB RENDERER
  // =========================================================================
  function renderCrmTab(ctx) {
    const { state, leads, escapeHtml } = ctx;
    const crm = state.adminCrm || {};
    const ezr = crm.ezrConfig || { configured: false, hasSubdomain: false, hasToken: false, readOnly: true };
    const accounts = crm.accounts || [];
    const orders = crm.orders || [];
    const deals = crm.deals || [];
    const tasks = crm.tasks || [];
    const notes = crm.notes || [];
    const assets = crm.assets || [];
    const locations = crm.locations || [];
    const members = crm.members || [];
    const syncLogs = crm.syncLogs || [];
    const subTab = state.adminCrmSubTab || 'customers';

    // Executive CRM Metrics
    const totalAccounts = accounts.length;
    const b2bCount = accounts.filter((a) => a.account_type === 'Business').length;
    const indivCount = accounts.filter((a) => a.account_type === 'Individual').length;
    const validOrders = orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Void');
    const totalRevenue = validOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const activeOrders = validOrders.filter((o) => o.status === 'Rented Out' || o.status === 'Booked');
    const activeOrderVal = activeOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const openDeals = deals.filter((d) => d.stage !== 'Booked / Won' && d.stage !== 'Lost');
    const openPipelineVal = openDeals.reduce((s, d) => s + (Number(d.estimated_value) || 0), 0);
    const atRiskCount = accounts.filter((a) => a.tier === 'At-Risk' || a.tier === 'Dormant').length;
    const openTasks = tasks.filter((t) => t.status !== 'Completed');
    const overdueTasks = openTasks.filter((t) => isOverdue(t.due_date, t.status)).length;

    const syncProgress = state.adminCrmSyncProgress;
    const selectedAccount = state.adminCrmSelectedAccountId
      ? accounts.find((a) => String(a.id) === String(state.adminCrmSelectedAccountId))
      : null;

    // Top Connection Command Bar
    const connBannerHtml = ezr.configured
      ? `
        <div class="crm-conn-bar crm-conn-bar--connected">
          <div class="crm-conn-left">
            <span class="crm-conn-dot crm-conn-dot--ok"></span>
            <div>
              <div class="crm-conn-title">
                EZRentOut Connected <span class="crm-readonly-pill">Read-Only GET</span>
              </div>
              <div class="crm-conn-meta">
                Tenant: <strong>${escapeHtml(ezr.subdomain)}.ezrentout.com</strong> ·
                Last Sync: <strong>${escapeHtml(fmtRelTime(crm.lastSyncAt))}</strong> ·
                Auto-refresh every 1 hr
              </div>
            </div>
          </div>
          <div class="admin-btn-group">
            <button type="button" class="admin-btn admin-btn--sm" id="crm-test-conn-btn">Test Connection</button>
            <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" id="crm-sync-now-btn" ${syncProgress ? 'disabled' : ''}>
              ${syncProgress ? 'Syncing…' : '↻ Sync Now from EZRentOut'}
            </button>
          </div>
        </div>
      `
      : `
        <div class="crm-conn-bar crm-conn-bar--pending">
          <div class="crm-conn-left">
            <span class="crm-conn-dot crm-conn-dot--warn"></span>
            <div>
              <div class="crm-conn-title">
                EZRentOut Read-Only Sync Ready to Connect <span class="crm-readonly-pill">Cloudflare Secrets Only</span>
              </div>
              <div class="crm-conn-meta">
                Add <code>EZRENTOUT_SUBDOMAIN</code> (${ezr.hasSubdomain ? '✓ set' : 'missing'}) and <code>EZRENTOUT_API_TOKEN</code> (${ezr.hasToken ? '✓ set' : 'missing'}) in <strong>Cloudflare Dashboard → Pages → maine-equipment-rentals → Settings → Variables &amp; Secrets</strong>. Local CRM pipeline, notes &amp; tasks work immediately.
              </div>
            </div>
          </div>
          <div class="admin-btn-group">
            <button type="button" class="admin-btn admin-btn--dark admin-btn--sm" data-crm-subtab="sync">View Setup Guide →</button>
          </div>
        </div>
      `;

    const progressHtml = syncProgress
      ? `
        <div class="crm-sync-progress">
          <div class="crm-sync-progress-head">
            <strong>${escapeHtml(syncProgress.label || 'Syncing from EZRentOut…')}</strong>
            <span>${syncProgress.pct || 0}%</span>
          </div>
          <div class="crm-sync-progress-track">
            <div class="crm-sync-progress-fill" style="width:${syncProgress.pct || 5}%;"></div>
          </div>
        </div>
      `
      : '';

    return `
      <div class="crm-workspace">
        ${connBannerHtml}
        ${progressHtml}

        <!-- 6 EXECUTIVE CRM KPI CARDS -->
        <div class="analytics-kpi-strip">
          <button type="button" class="analytics-kpi crm-kpi-btn" data-crm-kpi="customers">
            <span class="analytics-kpi-label">CRM Accounts</span>
            <strong class="analytics-kpi-val">${totalAccounts.toLocaleString('en-US')}</strong>
            <span class="analytics-kpi-sub">${b2bCount} B2B · ${indivCount} Individual</span>
          </button>

          <button type="button" class="analytics-kpi crm-kpi-btn" data-crm-kpi="orders">
            <span class="analytics-kpi-label">Synced Rental Revenue</span>
            <strong class="analytics-kpi-val">${fmtCurrency(totalRevenue)}</strong>
            <span class="analytics-kpi-sub">${validOrders.length} EZRentOut orders</span>
          </button>

          <button type="button" class="analytics-kpi crm-kpi-btn" data-crm-kpi="active-orders">
            <span class="analytics-kpi-label">Active / Booked Rentals</span>
            <strong class="analytics-kpi-val">${activeOrders.length}</strong>
            <span class="analytics-kpi-sub">${fmtCurrency(activeOrderVal)} active value</span>
          </button>

          <button type="button" class="analytics-kpi crm-kpi-btn" data-crm-kpi="pipeline">
            <span class="analytics-kpi-label">Open Sales Pipeline</span>
            <strong class="analytics-kpi-val">${fmtCurrency(openPipelineVal)}</strong>
            <span class="analytics-kpi-sub">${openDeals.length} active deal${openDeals.length === 1 ? '' : 's'}</span>
          </button>

          <button type="button" class="analytics-kpi crm-kpi-btn" data-crm-kpi="at-risk">
            <span class="analytics-kpi-label">At-Risk / Dormant</span>
            <strong class="analytics-kpi-val ${atRiskCount > 0 ? 'crm-val-warn' : ''}">${atRiskCount}</strong>
            <span class="analytics-kpi-sub">Repeat accounts to follow up</span>
          </button>

          <button type="button" class="analytics-kpi crm-kpi-btn" data-crm-kpi="tasks">
            <span class="analytics-kpi-label">Open Tasks</span>
            <strong class="analytics-kpi-val ${overdueTasks > 0 ? 'crm-val-alert' : ''}">${openTasks.length}</strong>
            <span class="analytics-kpi-sub">${overdueTasks ? `${overdueTasks} overdue` : 'On schedule'}</span>
          </button>
        </div>

        <!-- CRM SUB-NAVIGATION -->
        <div class="crm-subnav-bar">
          <div class="crm-subnav" role="tablist">
            <button type="button" class="crm-subtab ${subTab === 'customers' ? 'active' : ''}" data-crm-subtab="customers">
              Customer 360° <span class="crm-subcount">${totalAccounts}</span>
            </button>
            <button type="button" class="crm-subtab ${subTab === 'pipeline' ? 'active' : ''}" data-crm-subtab="pipeline">
              Sales Pipeline <span class="crm-subcount">${deals.length}</span>
            </button>
            <button type="button" class="crm-subtab ${subTab === 'tasks' ? 'active' : ''}" data-crm-subtab="tasks">
              Tasks &amp; Call Logs <span class="crm-subcount ${overdueTasks ? 'crm-subcount--alert' : ''}">${openTasks.length}</span>
            </button>
            <button type="button" class="crm-subtab ${subTab === 'orders' ? 'active' : ''}" data-crm-subtab="orders">
              EZRentOut Orders &amp; Fleet <span class="crm-subcount">${orders.length}</span>
            </button>
            <button type="button" class="crm-subtab ${subTab === 'sync' ? 'active' : ''}" data-crm-subtab="sync">
              EZRentOut Sync &amp; Setup
            </button>
          </div>
          <div class="admin-btn-group">
            <button type="button" class="admin-btn admin-btn--sm" id="crm-new-task-btn">+ Follow-Up Task</button>
            <button type="button" class="admin-btn admin-btn--sm" id="crm-new-account-btn">+ Add Account</button>
            <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" id="crm-new-deal-btn">+ New Deal</button>
          </div>
        </div>

        <!-- ACTIVE SUB-VIEW -->
        <div class="crm-subview">
          ${subTab === 'customers' ? renderCustomersSubView(ctx, accounts, orders, deals) : ''}
          ${subTab === 'pipeline' ? renderPipelineSubView(ctx, deals, leads) : ''}
          ${subTab === 'tasks' ? renderTasksSubView(ctx, tasks, notes, accounts) : ''}
          ${subTab === 'orders' ? renderOrdersAndFleetSubView(ctx, orders, assets) : ''}
          ${subTab === 'sync' ? renderSyncSetupSubView(ctx, ezr, crm, locations, members, syncLogs) : ''}
        </div>

        <!-- CUSTOMER 360° DRAWER (WHEN ACCOUNT SELECTED) -->
        ${selectedAccount ? renderAccountDrawer(ctx, selectedAccount, orders, deals, notes, tasks, leads) : ''}
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // SUB-VIEW 1: CUSTOMER 360° DIRECTORY
  // -------------------------------------------------------------------------
  function renderCustomersSubView(ctx, accounts) {
    const { state, escapeHtml } = ctx;
    const q = (state.adminCrmSearch || '').trim().toLowerCase();
    const typeF = state.adminCrmTypeFilter || '';
    const tierF = state.adminCrmTierFilter || '';
    const sortBy = state.adminCrmSort || 'spend';

    let list = accounts.filter((a) => {
      if (typeF && a.account_type !== typeF) return false;
      if (tierF === 'reengage') {
        if (a.tier !== 'At-Risk' && a.tier !== 'Dormant') return false;
      } else if (tierF && a.tier !== tierF) {
        return false;
      }
      if (q) {
        const hay = `${a.name} ${a.company_name || ''} ${a.email || ''} ${a.phone || ''} ${a.city || ''} ${a.custom_tags || ''} ${a.assigned_rep || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'recent') return String(b.last_order_date || '').localeCompare(String(a.last_order_date || ''));
      if (sortBy === 'orders') return (b.order_count || 0) - (a.order_count || 0);
      if (sortBy === 'balance') return (Number(b.open_balance) || 0) - (Number(a.open_balance) || 0);
      if (sortBy === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      return (Number(b.lifetime_spend) || 0) - (Number(a.lifetime_spend) || 0);
    });

    const rowsHtml = list.length
      ? list
          .slice(0, 150)
          .map((a) => {
            const isEzr = String(a.source || '').startsWith('ezrentout_');
            const tags = String(a.custom_tags || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 3);
            return `
              <tr class="crm-clickable-row" data-open-account="${a.id}">
                <td>
                  <div class="crm-acc-name">
                    <strong>${escapeHtml(a.name)}</strong>
                    <span class="crm-src-badge ${isEzr ? 'crm-src-badge--ezr' : 'crm-src-badge--local'}">${isEzr ? 'EZRentOut' : 'Local CRM'}</span>
                  </div>
                  <div class="admin-unit-sub">
                    ${a.company_name && a.company_name !== a.name ? `${escapeHtml(a.company_name)} · ` : ''}
                    ${a.email ? escapeHtml(a.email) : 'No email'}${a.phone ? ` · ${escapeHtml(a.phone)}` : ''}
                  </div>
                </td>
                <td><span class="admin-cat-chip">${escapeHtml(a.account_type || 'Individual')}</span></td>
                <td>${renderTierPill(a.tier, escapeHtml)}</td>
                <td class="admin-rate-cell"><strong>${fmtCurrencyExact(a.lifetime_spend)}</strong></td>
                <td class="admin-rate-cell">
                  <strong>${a.order_count || 0}</strong>
                  ${a.active_order_count > 0 ? `<span class="crm-active-rent-pill">${a.active_order_count} active</span>` : ''}
                </td>
                <td class="admin-rate-cell" style="color:${(Number(a.open_balance) || 0) > 0 ? '#b91c1c' : '#64748b'};font-weight:${(Number(a.open_balance) || 0) > 0 ? '700' : '400'};">
                  ${fmtCurrencyExact(a.open_balance)}
                </td>
                <td>${a.last_order_date ? escapeHtml(a.last_order_date) : '<span style="color:#94a3b8;">—</span>'}</td>
                <td>
                  <div style="font-size:12.5px;font-weight:600;color:#1e293b;">${escapeHtml(a.assigned_rep || 'Unassigned')}</div>
                  <div class="admin-unit-sub">${escapeHtml(a.preferred_branch || 'Manchester')}</div>
                </td>
                <td>
                  ${tags.length ? tags.map((t) => `<span class="crm-tag-chip">${escapeHtml(t)}</span>`).join(' ') : '<span style="color:#94a3b8;font-size:12px;">—</span>'}
                </td>
                <td>
                  <button type="button" class="admin-btn admin-btn--sm" data-open-account="${a.id}">360° View</button>
                </td>
              </tr>
            `;
          })
          .join('')
      : `
        <tr>
          <td colspan="10" style="text-align:center;padding:38px 18px;color:#64748b;">
            <div style="font-weight:700;color:#0f172a;margin-bottom:6px;">
              ${accounts.length ? 'No accounts match your current filter.' : 'No CRM accounts synced or added yet.'}
            </div>
            <div style="font-size:13px;">
              ${
                accounts.length
                  ? 'Try clearing the search or health tier filter.'
                  : 'Connect your read-only EZRentOut Cloudflare Secrets and click Sync Now, or click "+ Add Account" to start building your local directory.'
              }
            </div>
          </td>
        </tr>
      `;

    return `
      <div class="admin-panel">
        <div class="admin-toolbar">
          <div class="admin-toolbar-row">
            <div class="admin-filter-group">
              <input
                type="search"
                id="crm-account-search"
                class="admin-search-input"
                placeholder="Search customer, company, email, phone, rep or tag…"
                value="${escapeHtml(state.adminCrmSearch || '')}"
              />
              <select id="crm-type-filter" class="admin-select" aria-label="Filter account type">
                <option value="">All Account Types</option>
                <option value="Business" ${typeF === 'Business' ? 'selected' : ''}>B2B Businesses</option>
                <option value="Individual" ${typeF === 'Individual' ? 'selected' : ''}>Individual Customers</option>
                <option value="Contact" ${typeF === 'Contact' ? 'selected' : ''}>Business Contacts</option>
              </select>
              <select id="crm-tier-filter" class="admin-select" aria-label="Filter health tier">
                <option value="">All Health Tiers</option>
                <option value="VIP" ${tierF === 'VIP' ? 'selected' : ''}>VIP ($10k+ / 10+ orders)</option>
                <option value="Repeat" ${tierF === 'Repeat' ? 'selected' : ''}>Repeat Renters</option>
                <option value="Active" ${tierF === 'Active' ? 'selected' : ''}>Active</option>
                <option value="reengage" ${tierF === 'reengage' ? 'selected' : ''}>At-Risk &amp; Dormant</option>
                <option value="At-Risk" ${tierF === 'At-Risk' ? 'selected' : ''}>At-Risk (90–180d)</option>
                <option value="Dormant" ${tierF === 'Dormant' ? 'selected' : ''}>Dormant (180d+)</option>
                <option value="Prospect" ${tierF === 'Prospect' ? 'selected' : ''}>Prospects</option>
              </select>
              <select id="crm-sort-select" class="admin-select" aria-label="Sort accounts">
                <option value="spend" ${sortBy === 'spend' ? 'selected' : ''}>Sort: Lifetime Spend</option>
                <option value="recent" ${sortBy === 'recent' ? 'selected' : ''}>Sort: Most Recent Rental</option>
                <option value="orders" ${sortBy === 'orders' ? 'selected' : ''}>Sort: Order Count</option>
                <option value="balance" ${sortBy === 'balance' ? 'selected' : ''}>Sort: Open Balance</option>
                <option value="name" ${sortBy === 'name' ? 'selected' : ''}>Sort: Name A–Z</option>
              </select>
            </div>
            <div class="admin-btn-group">
              <span style="font-size:12.5px;color:#64748b;font-weight:600;">${list.length} account${list.length === 1 ? '' : 's'}</span>
              <button type="button" class="admin-btn admin-btn--sm" id="crm-export-accounts-btn">⬇ Export CSV</button>
            </div>
          </div>
        </div>

        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Customer / Company</th>
                <th>Type</th>
                <th>Tier</th>
                <th>Lifetime Spend</th>
                <th>Orders</th>
                <th>Open Balance</th>
                <th>Last Rental</th>
                <th>Rep / Branch</th>
                <th>CRM Tags</th>
                <th>Profile</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // SUB-VIEW 2: SALES PIPELINE KANBAN
  // -------------------------------------------------------------------------
  function renderPipelineSubView(ctx, deals, leads) {
    const { escapeHtml } = ctx;
    const convertedLeadIds = new Set(deals.map((d) => d.lead_id).filter(Boolean));
    const unconvertedLeads = (leads || []).filter((l) => !convertedLeadIds.has(l.id) && l.status !== 'Archived');

    const trayHtml = unconvertedLeads.length
      ? `
        <div class="crm-leads-tray">
          <div class="crm-leads-tray-head">
            <strong>Unconverted Website Inquiries (${unconvertedLeads.length})</strong>
            <span>1-click promote website inquiries into the Sales Pipeline</span>
          </div>
          <div class="crm-leads-tray-list">
            ${unconvertedLeads
              .slice(0, 6)
              .map(
                (l) => `
                <div class="crm-lead-chip-card">
                  <div>
                    <strong>${escapeHtml(l.first_name)} ${escapeHtml(l.last_name)}</strong>
                    <div class="admin-unit-sub">${escapeHtml(l.equipment_title || l.lead_type || 'Inquiry')} · ${escapeHtml(l.location_preference || 'Manchester')}</div>
                  </div>
                  <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" data-promote-lead="${l.id}">→ Pipeline</button>
                </div>
              `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    const columnsHtml = DEAL_STAGES.map((st) => {
      const stageDeals = deals.filter((d) => d.stage === st.key);
      const stageTotal = stageDeals.reduce((sum, d) => sum + (Number(d.estimated_value) || 0), 0);

      const cardsHtml = stageDeals.length
        ? stageDeals
            .map(
              (d) => `
              <div class="crm-deal-card">
                <div class="crm-deal-top">
                  <strong class="crm-deal-title">${escapeHtml(d.title)}</strong>
                  <span class="crm-deal-val">${fmtCurrency(d.estimated_value)}</span>
                </div>
                <div class="crm-deal-meta">
                  ${d.company_name ? `<span>${escapeHtml(d.company_name)}</span>` : ''}
                  ${d.contact_name ? `<span>${escapeHtml(d.contact_name)}</span>` : ''}
                  ${d.equipment_interest ? `<span>🚜 ${escapeHtml(d.equipment_interest)}</span>` : ''}
                </div>
                <div class="crm-deal-foot">
                  <span>${escapeHtml(d.branch || 'Manchester')} · ${escapeHtml((d.assigned_to || '').split('@')[0] || 'Unassigned')}</span>
                  ${d.expected_close_date ? `<span>Due ${escapeHtml(d.expected_close_date)}</span>` : ''}
                </div>
                <div class="crm-deal-controls">
                  <select class="crm-stage-select" data-deal-stage="${d.id}" aria-label="Change stage for ${escapeHtml(d.title)}">
                    ${DEAL_STAGES.map((opt) => `<option value="${escapeHtml(opt.key)}" ${opt.key === d.stage ? 'selected' : ''}>${escapeHtml(opt.key)}</option>`).join('')}
                  </select>
                  <button type="button" class="admin-btn admin-btn--sm" data-edit-deal="${d.id}">Edit</button>
                  <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-delete-deal="${d.id}" title="Delete deal">×</button>
                </div>
              </div>
            `
            )
            .join('')
        : `<div class="crm-kanban-empty">No deals in ${escapeHtml(st.key)}</div>`;

      return `
        <div class="crm-kanban-col">
          <div class="crm-kanban-head" style="border-top:3px solid ${st.color};background:${st.bg};">
            <div class="crm-kanban-title">
              <strong>${escapeHtml(st.key)}</strong>
              <span class="crm-kanban-count">${stageDeals.length}</span>
            </div>
            <div class="crm-kanban-sum">${fmtCurrency(stageTotal)}</div>
          </div>
          <div class="crm-kanban-body">${cardsHtml}</div>
        </div>
      `;
    }).join('');

    return `
      ${trayHtml}
      <div class="crm-kanban-board">${columnsHtml}</div>
    `;
  }

  // -------------------------------------------------------------------------
  // SUB-VIEW 3: FOLLOW-UP TASKS & INTERNAL ACTIVITY FEED
  // -------------------------------------------------------------------------
  function renderTasksSubView(ctx, tasks, notes, accounts) {
    const { state, escapeHtml } = ctx;
    const filter = state.adminCrmTaskFilter || 'open';
    const accById = new Map(accounts.map((a) => [a.id, a]));
    const myEmail = (state.adminUser && state.adminUser.email) || '';

    const filteredTasks = tasks.filter((t) => {
      if (filter === 'open') return t.status !== 'Completed';
      if (filter === 'completed') return t.status === 'Completed';
      if (filter === 'mine') return t.status !== 'Completed' && String(t.assigned_to || '').toLowerCase() === myEmail.toLowerCase();
      return true;
    });

    const tasksHtml = filteredTasks.length
      ? filteredTasks
          .map((t) => {
            const done = t.status === 'Completed';
            const late = isOverdue(t.due_date, t.status);
            const acc = t.account_id ? accById.get(t.account_id) : null;
            return `
              <div class="crm-task-item ${done ? 'is-done' : ''} ${late ? 'is-overdue' : ''}">
                <input type="checkbox" class="crm-task-check" data-toggle-task="${t.id}" ${done ? 'checked' : ''} aria-label="Mark task complete" />
                <div class="crm-task-main">
                  <div class="crm-task-title-row">
                    <strong>${escapeHtml(t.title)}</strong>
                    <span class="crm-prio-pill crm-prio-pill--${escapeHtml((t.priority || 'Normal').toLowerCase())}">${escapeHtml(t.priority || 'Normal')}</span>
                  </div>
                  <div class="crm-task-meta">
                    ${t.due_date ? `<span class="${late ? 'crm-text-late' : ''}">${late ? '⚠ Overdue: ' : 'Due '}${escapeHtml(t.due_date)}</span>` : '<span>No due date</span>'}
                    <span>·</span>
                    <span>Assigned: ${escapeHtml((t.assigned_to || 'Unassigned').split('@')[0])}</span>
                    ${acc ? `<span>·</span><button type="button" class="analytics-inline-link" data-open-account="${acc.id}">${escapeHtml(acc.name)}</button>` : ''}
                  </div>
                  ${t.notes ? `<div class="crm-task-notes">${escapeHtml(t.notes)}</div>` : ''}
                </div>
                <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-delete-task="${t.id}" title="Delete task">×</button>
              </div>
            `;
          })
          .join('')
      : `<div class="analytics-demand-empty">No ${filter === 'completed' ? 'completed' : 'open'} follow-up tasks yet. Click "+ Follow-Up Task" above to schedule a call or quote reminder.</div>`;

    const notesHtml = notes.length
      ? notes
          .slice(0, 60)
          .map((n) => {
            const acc = n.account_id ? accById.get(n.account_id) : null;
            return `
              <div class="crm-note-item">
                <div class="crm-note-head">
                  <div>
                    <span class="crm-act-badge">${escapeHtml(n.activity_type || 'Note')}</span>
                    <strong>${escapeHtml(n.author_name || n.author_email)}</strong>
                    ${acc ? ` on <button type="button" class="analytics-inline-link" data-open-account="${acc.id}">${escapeHtml(acc.name)}</button>` : ''}
                  </div>
                  <div class="crm-note-right">
                    <span>${escapeHtml(fmtRelTime(n.created_at))}</span>
                    <button type="button" class="crm-note-del" data-delete-note="${n.id}" title="Delete note">×</button>
                  </div>
                </div>
                <div class="crm-note-body">${escapeHtml(n.body)}</div>
              </div>
            `;
          })
          .join('')
      : `<div class="analytics-demand-empty">No call logs or internal notes recorded yet. Notes are stored strictly inside your Admin Portal database and are never written back to EZRentOut.</div>`;

    const accountOpts = accounts
      .slice(0, 200)
      .map((a) => `<option value="${a.id}">${escapeHtml(a.name)}</option>`)
      .join('');

    return `
      <div class="analytics-grid-2">
        <section class="admin-card">
          <div class="analytics-card-head analytics-card-head--compact">
            <div>
              <h3>Follow-Up Tasks &amp; Reminders</h3>
              <p class="analytics-card-sub">Internal counter &amp; sales tasks (local D1 only)</p>
            </div>
            <div class="analytics-segmented">
              <button type="button" class="analytics-seg-btn ${filter === 'open' ? 'active' : ''}" data-task-filter="open">Open</button>
              <button type="button" class="analytics-seg-btn ${filter === 'mine' ? 'active' : ''}" data-task-filter="mine">Mine</button>
              <button type="button" class="analytics-seg-btn ${filter === 'completed' ? 'active' : ''}" data-task-filter="completed">Done</button>
              <button type="button" class="analytics-seg-btn ${filter === 'all' ? 'active' : ''}" data-task-filter="all">All</button>
            </div>
          </div>
          <div class="analytics-card-body">
            <div class="crm-tasks-list">${tasksHtml}</div>
          </div>
        </section>

        <section class="admin-card">
          <div class="analytics-card-head analytics-card-head--compact">
            <div>
              <h3>Team Call Logs &amp; Internal Notes</h3>
              <p class="analytics-card-sub">Private to authorized MER staff — never pushed to EZRentOut</p>
            </div>
          </div>
          <div class="analytics-card-body">
            <form id="crm-quick-note-form" class="crm-quick-note-form">
              <div class="crm-quick-note-row">
                <select name="activity_type" class="admin-select analytics-select-sm">
                  <option value="Call">Call Log</option>
                  <option value="Note">Internal Note</option>
                  <option value="Email">Email</option>
                  <option value="Quote Sent">Quote Sent</option>
                  <option value="Site Visit">Site Visit</option>
                  <option value="SMS">Text / SMS</option>
                </select>
                <select name="account_id" class="admin-select analytics-select-sm" style="flex:1;">
                  <option value="">General Team Activity (No Specific Account)</option>
                  ${accountOpts}
                </select>
              </div>
              <textarea name="body" class="ds-textarea" rows="2" placeholder="Log a customer call, quote follow-up, jobsite delivery note…" required></textarea>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="admin-btn admin-btn--dark admin-btn--sm">Log Activity</button>
              </div>
            </form>
            <div class="crm-notes-feed">${notesHtml}</div>
          </div>
        </section>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // SUB-VIEW 4: SYNCED EZRENTOUT ORDERS & LIVE FLEET STATUS
  // -------------------------------------------------------------------------
  function renderOrdersAndFleetSubView(ctx, orders, assets) {
    const { state, escapeHtml } = ctx;
    const mode = state.adminCrmOrdersMode || 'orders';
    const q = (state.adminCrmOrderSearch || '').trim().toLowerCase();
    const stFilter = state.adminCrmOrderStatus || '';

    if (mode === 'assets') {
      const filteredAssets = assets.filter((a) => {
        if (stFilter && a.mapped_status !== stFilter) return false;
        if (q) {
          const hay = `${a.name} ${a.identifier || ''} ${a.sequence_num || ''} ${a.group_name || ''} ${a.location_name || ''} ${a.checked_out_to || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const avail = assets.filter((a) => a.mapped_status === 'Available').length;
      const onRent = assets.filter((a) => a.mapped_status === 'On Rent').length;
      const maint = assets.filter((a) => a.mapped_status === 'Maintenance' || a.in_maintenance === 1).length;
      const matched = assets.filter((a) => a.matched_equipment_id).length;

      const rowsHtml = filteredAssets.length
        ? filteredAssets
            .slice(0, 200)
            .map(
              (a) => `
              <tr>
                <td>
                  <strong>${escapeHtml(a.name)}</strong>
                  <div class="admin-unit-sub">EZR #${escapeHtml(a.sequence_num || a.ezr_asset_id)}${a.identifier ? ` · ID: ${escapeHtml(a.identifier)}` : ''}</div>
                </td>
                <td>${escapeHtml(a.group_name || '—')}</td>
                <td>${escapeHtml(a.location_name || '—')}</td>
                <td>
                  <span class="status-badge status-${escapeHtml(a.mapped_status === 'On Rent' ? 'Contacted' : a.mapped_status === 'Maintenance' ? 'New' : 'Available')}">${escapeHtml(a.mapped_status)}</span>
                  <div class="admin-unit-sub">${escapeHtml(a.ezr_status || '')}</div>
                </td>
                <td>${escapeHtml(a.checked_out_to || a.maintenance_note || '—')}</td>
                <td>
                  ${a.matched_equipment_id ? `<span class="analytics-live-badge">Matched Unit #${a.matched_equipment_id}</span>` : `<span style="color:#94a3b8;font-size:12px;">EZR Only</span>`}
                </td>
              </tr>
            `
            )
            .join('')
        : `<tr><td colspan="6" style="text-align:center;padding:34px;color:#64748b;">No EZRentOut assets synced yet.</td></tr>`;

      return `
        <div class="admin-panel">
          <div class="admin-toolbar">
            <div class="admin-toolbar-row">
              <div class="admin-filter-group">
                <div class="analytics-segmented">
                  <button type="button" class="analytics-seg-btn" data-crm-orders-mode="orders">Rental Orders (${orders.length})</button>
                  <button type="button" class="analytics-seg-btn active" data-crm-orders-mode="assets">Live Asset Status (${assets.length})</button>
                </div>
                <input type="search" id="crm-order-search" class="admin-search-input" placeholder="Search asset name, stock #, group, customer…" value="${escapeHtml(state.adminCrmOrderSearch || '')}" />
                <select id="crm-order-status" class="admin-select">
                  <option value="">All Statuses</option>
                  <option value="Available" ${stFilter === 'Available' ? 'selected' : ''}>Available (${avail})</option>
                  <option value="On Rent" ${stFilter === 'On Rent' ? 'selected' : ''}>On Rent (${onRent})</option>
                  <option value="Maintenance" ${stFilter === 'Maintenance' ? 'selected' : ''}>Maintenance (${maint})</option>
                </select>
              </div>
              <span style="font-size:12.5px;color:#475569;font-weight:700;">${matched} matched to website fleet</span>
            </div>
          </div>
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>EZRentOut Asset</th>
                  <th>Group</th>
                  <th>Location</th>
                  <th>Live Status</th>
                  <th>Rented To / Maintenance Note</th>
                  <th>Website Fleet Link</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    const filteredOrders = orders.filter((o) => {
      if (stFilter && o.status !== stFilter) return false;
      if (q) {
        const hay = `${o.order_number || ''} ${o.customer_name || ''} ${o.business_name || ''} ${o.items_summary || ''} ${o.location_name || ''} ${o.assigned_rep || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const rowsHtml = filteredOrders.length
      ? filteredOrders
          .slice(0, 200)
          .map(
            (o) => `
            <tr>
              <td><strong>#${escapeHtml(o.order_number || o.ezr_order_id)}</strong></td>
              <td>
                <strong>${escapeHtml(o.business_name || o.customer_name || '—')}</strong>
                ${o.business_name && o.customer_name && o.business_name !== o.customer_name ? `<div class="admin-unit-sub">${escapeHtml(o.customer_name)}</div>` : ''}
              </td>
              <td>${renderOrderStatusPill(o.status, escapeHtml)}</td>
              <td style="white-space:nowrap;">${escapeHtml(o.start_date || '—')} ${o.due_date ? `→ ${escapeHtml(o.due_date)}` : ''}</td>
              <td>
                <div style="max-width:250px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(o.items_summary || o.description || '')}">
                  ${escapeHtml(o.items_summary || o.description || `${o.item_count || 0} item(s)`)}
                </div>
              </td>
              <td class="admin-rate-cell"><strong>${fmtCurrencyExact(o.total_amount)}</strong></td>
              <td class="admin-rate-cell" style="color:${(Number(o.balance_due) || 0) > 0 ? '#b91c1c' : '#64748b'};font-weight:${(Number(o.balance_due) || 0) > 0 ? '700' : '400'};">
                ${fmtCurrencyExact(o.balance_due)}
              </td>
              <td>
                <div style="font-size:12.5px;font-weight:600;">${escapeHtml(o.location_name || '—')}</div>
                <div class="admin-unit-sub">${escapeHtml(o.assigned_rep || '')}</div>
              </td>
            </tr>
          `
          )
          .join('')
      : `<tr><td colspan="8" style="text-align:center;padding:34px;color:#64748b;">No EZRentOut rental orders synced yet.</td></tr>`;

    return `
      <div class="admin-panel">
        <div class="admin-toolbar">
          <div class="admin-toolbar-row">
            <div class="admin-filter-group">
              <div class="analytics-segmented">
                <button type="button" class="analytics-seg-btn active" data-crm-orders-mode="orders">Rental Orders (${orders.length})</button>
                <button type="button" class="analytics-seg-btn" data-crm-orders-mode="assets">Live Asset Status (${assets.length})</button>
              </div>
              <input type="search" id="crm-order-search" class="admin-search-input" placeholder="Search order #, customer, equipment, rep…" value="${escapeHtml(state.adminCrmOrderSearch || '')}" />
              <select id="crm-order-status" class="admin-select">
                <option value="">All Order Statuses</option>
                <option value="Rented Out" ${stFilter === 'Rented Out' ? 'selected' : ''}>Rented Out</option>
                <option value="Booked" ${stFilter === 'Booked' ? 'selected' : ''}>Booked</option>
                <option value="Completed" ${stFilter === 'Completed' ? 'selected' : ''}>Completed</option>
                <option value="Returned" ${stFilter === 'Returned' ? 'selected' : ''}>Returned</option>
                <option value="Draft" ${stFilter === 'Draft' ? 'selected' : ''}>Draft / Quote</option>
              </select>
            </div>
            <span style="font-size:12.5px;color:#64748b;font-weight:600;">Showing ${filteredOrders.length} orders (read-only mirror)</span>
          </div>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Account / Customer</th>
                <th>Status</th>
                <th>Dates</th>
                <th>Equipment / Notes</th>
                <th>Total</th>
                <th>Balance Due</th>
                <th>Branch / Rep</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // SUB-VIEW 5: EZRENTOUT CONNECTION & SYNC AUDIT
  // -------------------------------------------------------------------------
  function renderSyncSetupSubView(ctx, ezr, crm, locations, members, syncLogs) {
    const { state, escapeHtml } = ctx;
    const applyFleet = state.adminCrmApplyFleet !== false;

    const logsHtml = syncLogs.length
      ? syncLogs
          .map(
            (l) => `
            <tr>
              <td style="white-space:nowrap;">${escapeHtml(fmtRelTime(l.finished_at || l.started_at))}</td>
              <td><span class="admin-cat-chip">${escapeHtml(l.trigger_type === 'auto_hourly' ? 'Auto (1h)' : 'Manual')}</span></td>
              <td><span class="analytics-live-badge">${escapeHtml(l.status)}</span></td>
              <td>${l.businesses_count || 0} biz · ${l.customers_count || 0} cust · ${l.contacts_count || 0} contacts</td>
              <td>${l.orders_count || 0} orders · ${l.assets_count || 0} assets</td>
              <td>${l.fleet_updated_count || 0} fleet statuses</td>
              <td>${escapeHtml(l.rate_limit_remaining || '—')}</td>
            </tr>
          `
          )
          .join('')
      : `<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">No sync runs completed yet.</td></tr>`;

    return `
      <div class="analytics-grid-2">
        <section class="admin-card">
          <div class="admin-card-head">
            <h3>Cloudflare Pages Secret Configuration</h3>
            <span class="crm-readonly-pill">Read-Only GET Only</span>
          </div>
          <div class="admin-card-body">
            <div class="crm-secret-status-grid">
              <div class="crm-secret-row">
                <span><code>EZRENTOUT_SUBDOMAIN</code></span>
                <strong style="color:${ezr.hasSubdomain ? '#166534' : '#b91c1c'};">
                  ${ezr.hasSubdomain ? `✓ Configured (${escapeHtml(ezr.subdomain)}.ezrentout.com)` : '✗ Not Set'}
                </strong>
              </div>
              <div class="crm-secret-row">
                <span><code>EZRENTOUT_API_TOKEN</code></span>
                <strong style="color:${ezr.hasToken ? '#166534' : '#b91c1c'};">
                  ${ezr.hasToken ? '✓ Configured (Encrypted Cloudflare Secret)' : '✗ Not Set'}
                </strong>
              </div>
            </div>

            <ol class="crm-setup-steps">
              <li>In <strong>EZRentOut</strong> (as Account Owner), go to <strong>Settings → Add Ons / API Integration</strong>, enable the API, and copy your <strong>Company Access Token</strong>.</li>
              <li>Open <strong>Cloudflare Dashboard → Workers &amp; Pages → maine-equipment-rentals → Settings → Variables and Secrets</strong>.</li>
              <li>Add variable <code>EZRENTOUT_SUBDOMAIN</code> (Text) set to your EZRentOut subdomain (just the prefix before <code>.ezrentout.com</code>).</li>
              <li>Add variable <code>EZRENTOUT_API_TOKEN</code> (<strong>Encrypt / Secret</strong>) set to your EZRentOut Company Access Token.</li>
              <li>Click <strong>Save and Deploy</strong> (or trigger a redeploy), then click <strong>Test Read-Only Connection</strong> below.</li>
            </ol>

            <div class="admin-checkbox-row" style="margin-top:14px;">
              <label>
                <input type="checkbox" id="crm-apply-fleet-toggle" ${applyFleet ? 'checked' : ''} />
                Automatically update Available / On Rent / Maintenance status on matched website fleet units during sync
              </label>
            </div>

            <div class="admin-btn-group">
              <button type="button" class="admin-btn admin-btn--dark" id="crm-test-conn-btn-2">Test Read-Only Connection</button>
              <button type="button" class="admin-btn admin-btn--primary" id="crm-sync-now-btn-2" ${!ezr.configured || state.adminCrmSyncProgress ? 'disabled' : ''}>↻ Run Full EZRentOut Sync Now</button>
            </div>
            <div id="crm-conn-test-result" style="margin-top:12px;font-size:13px;"></div>
          </div>
        </section>

        <section class="admin-card">
          <div class="admin-card-head">
            <h3>Read-Only Security Guarantee &amp; Synced Refs</h3>
          </div>
          <div class="admin-card-body">
            <p style="margin-top:0;font-size:13.5px;color:#334155;line-height:1.55;">
              This integration is architected as a <strong>100% read-only pull</strong> from EZRentOut. Outbound requests hardcode HTTP <code>GET</code> across only these endpoints:
            </p>
            <div class="crm-endpoints-grid">
              <code>GET /locations.api</code>
              <code>GET /members.api</code>
              <code>GET /businesses.api</code>
              <code>GET /contacts.api</code>
              <code>GET /customers.api</code>
              <code>GET /baskets.api</code>
              <code>GET /assets.api</code>
              <code>GET /services.api</code>
            </div>
            <p style="font-size:12.5px;color:#64748b;margin:12px 0 14px;">
              All CRM notes, call logs, tasks, pipeline deals, and custom tags are stored exclusively in your private Cloudflare D1 database and are <strong>never sent back to EZRentOut</strong>. Auto-refresh checks for new EZRentOut data every <strong>1 hour</strong> while the Admin Portal is in use.
            </p>

            <div class="crm-refs-split">
              <div>
                <h4 class="crm-mini-heading">Synced EZRentOut Locations (${locations.length})</h4>
                <div class="crm-mini-chips">
                  ${locations.length ? locations.map((l) => `<span class="analytics-mini-pill">${escapeHtml(l.name)}${l.city ? ` (${escapeHtml(l.city)})` : ''}</span>`).join('') : '<span class="admin-unit-sub">Populates on first sync</span>'}
                </div>
              </div>
              <div>
                <h4 class="crm-mini-heading">Synced EZRentOut Staff Reps (${members.length})</h4>
                <div class="crm-mini-chips">
                  ${members.length ? members.slice(0, 12).map((m) => `<span class="analytics-mini-pill">${escapeHtml(m.name)}</span>`).join('') : '<span class="admin-unit-sub">Populates on first sync</span>'}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section class="admin-card">
        <div class="analytics-card-head analytics-card-head--compact">
          <div>
            <h3>EZRentOut Sync History</h3>
            <p class="analytics-card-sub">Most recent manual and hourly automatic pulls</p>
          </div>
          <span style="font-size:12.5px;color:#475569;">Last sync: <strong>${escapeHtml(fmtRelTime(crm.lastSyncAt))}</strong></span>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Completed</th>
                <th>Trigger</th>
                <th>Status</th>
                <th>Accounts Pulled</th>
                <th>Orders &amp; Assets</th>
                <th>Fleet Matched</th>
                <th>API Quota Left</th>
              </tr>
            </thead>
            <tbody>${logsHtml}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  // -------------------------------------------------------------------------
  // CUSTOMER 360° SLIDE-OVER PROFILE DRAWER
  // -------------------------------------------------------------------------
  function renderAccountDrawer(ctx, acc, orders, deals, notes, tasks, leads) {
    const { state, escapeHtml } = ctx;
    const isEzr = String(acc.source || '').startsWith('ezrentout_');
    const accOrders = orders.filter(
      (o) =>
        (acc.ezr_id && o.account_ezr_id === acc.ezr_id) ||
        (acc.name && (String(o.business_name || '').toLowerCase() === acc.name.toLowerCase() || String(o.customer_name || '').toLowerCase() === acc.name.toLowerCase()))
    );
    const accDeals = deals.filter((d) => String(d.account_id) === String(acc.id));
    const accNotes = notes.filter((n) => String(n.account_id) === String(acc.id));
    const accTasks = tasks.filter((t) => String(t.account_id) === String(acc.id));
    const accLeads = (leads || []).filter(
      (l) =>
        (acc.email && l.email && l.email.toLowerCase() === acc.email.toLowerCase()) ||
        (acc.name && `${l.first_name || ''} ${l.last_name || ''}`.trim().toLowerCase() === acc.name.toLowerCase())
    );

    const repOptions = Array.from(
      new Set([...(state.adminAllowedEmails || []), ...((state.adminCrm && state.adminCrm.members) || []).map((m) => m.name), acc.assigned_rep].filter(Boolean))
    );

    return `
      <div class="crm-drawer-backdrop" id="crm-drawer-backdrop">
        <aside class="crm-drawer" role="dialog" aria-label="Customer 360 Profile">
          <div class="crm-drawer-head">
            <div>
              <div class="analytics-title-inline">
                <h3>${escapeHtml(acc.name)}</h3>
                ${renderTierPill(acc.tier, escapeHtml)}
                <span class="crm-src-badge ${isEzr ? 'crm-src-badge--ezr' : 'crm-src-badge--local'}">${isEzr ? 'EZRentOut Read-Only' : 'Local CRM'}</span>
              </div>
              <div class="crm-drawer-sub">
                ${escapeHtml(acc.account_type || 'Individual')}
                ${acc.industry ? ` · ${escapeHtml(acc.industry)}` : ''}
                ${acc.tax_exempt ? ' · Tax Exempt' : ''}
              </div>
            </div>
            <button type="button" class="modal-close-btn" id="crm-drawer-close" aria-label="Close profile">&times;</button>
          </div>

          <div class="crm-drawer-body">
            <!-- Quick Contact & Stats -->
            <div class="crm-drawer-stats">
              <div><span>Lifetime Spend</span><strong>${fmtCurrencyExact(acc.lifetime_spend)}</strong></div>
              <div><span>Total Orders</span><strong>${acc.order_count || 0}</strong></div>
              <div><span>Active Rentals</span><strong>${acc.active_order_count || 0}</strong></div>
              <div><span>Open Balance</span><strong style="color:${(Number(acc.open_balance) || 0) > 0 ? '#b91c1c' : '#0f172a'};">${fmtCurrencyExact(acc.open_balance)}</strong></div>
            </div>

            <div class="crm-drawer-contact">
              <div><strong>Email:</strong> ${acc.email ? `<a href="mailto:${escapeHtml(acc.email)}">${escapeHtml(acc.email)}</a>` : '—'}</div>
              <div><strong>Phone:</strong> ${acc.phone ? `<a href="tel:${escapeHtml(acc.phone)}">${escapeHtml(acc.phone)}</a>` : '—'}</div>
              <div><strong>Address:</strong> ${escapeHtml([acc.address, acc.city, acc.state].filter(Boolean).join(', ') || '—')}</div>
              <div><strong>Last Rental:</strong> ${escapeHtml(acc.last_order_date || 'None synced')}</div>
            </div>

            <!-- Local CRM Metadata Editor (Preserved across EZRentOut syncs) -->
            <form id="crm-drawer-meta-form" class="crm-drawer-section" data-acc-id="${acc.id}">
              <div class="crm-drawer-sec-head">
                <h4>Local CRM Settings</h4>
                <span>Saved locally · never written to EZRentOut</span>
              </div>
              <div class="ds-form-row-2">
                <div class="ds-form-group">
                  <label class="admin-field-label">Account Tier</label>
                  <select name="tier" class="ds-select">
                    ${['VIP', 'Repeat', 'Active', 'At-Risk', 'Dormant', 'Prospect'].map((t) => `<option value="${t}" ${acc.tier === t ? 'selected' : ''}>${t}</option>`).join('')}
                  </select>
                </div>
                <div class="ds-form-group">
                  <label class="admin-field-label">Preferred Branch</label>
                  <select name="preferred_branch" class="ds-select">
                    <option value="Manchester" ${(acc.preferred_branch || 'Manchester') === 'Manchester' ? 'selected' : ''}>Manchester</option>
                    <option value="Hermon" ${acc.preferred_branch === 'Hermon' ? 'selected' : ''}>Hermon</option>
                  </select>
                </div>
              </div>
              <div class="ds-form-row-2">
                <div class="ds-form-group">
                  <label class="admin-field-label">Assigned Rep</label>
                  <select name="assigned_rep" class="ds-select">
                    <option value="">Unassigned</option>
                    ${repOptions.map((r) => `<option value="${escapeHtml(r)}" ${acc.assigned_rep === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
                  </select>
                </div>
                <div class="ds-form-group">
                  <label class="admin-field-label">Custom Tags (comma-separated)</label>
                  <input type="text" name="custom_tags" class="ds-input" placeholder="e.g. Earthwork, Net-30, Priority" value="${escapeHtml(acc.custom_tags || '')}" />
                </div>
              </div>
              <div class="admin-btn-group">
                <button type="submit" class="admin-btn admin-btn--dark admin-btn--sm">Save CRM Tags &amp; Rep</button>
                <button type="button" class="admin-btn admin-btn--primary admin-btn--sm" id="crm-drawer-new-deal-btn" data-acc-id="${acc.id}">+ New Pipeline Deal</button>
                ${!isEzr ? `<button type="button" class="admin-btn admin-btn--danger admin-btn--sm" id="crm-drawer-delete-acc-btn" data-acc-id="${acc.id}">Delete Local Account</button>` : ''}
              </div>
            </form>

            <!-- Rental Order History (EZRentOut) -->
            <div class="crm-drawer-section">
              <div class="crm-drawer-sec-head">
                <h4>EZRentOut Rental History (${accOrders.length})</h4>
              </div>
              ${
                accOrders.length
                  ? `<div class="crm-mini-list">
                      ${accOrders
                        .slice(0, 15)
                        .map(
                          (o) => `
                          <div class="crm-mini-row">
                            <div>
                              <strong>Order #${escapeHtml(o.order_number || o.ezr_order_id)}</strong> ${renderOrderStatusPill(o.status, escapeHtml)}
                              <div class="admin-unit-sub">${escapeHtml(o.start_date || '—')} ${o.due_date ? `→ ${escapeHtml(o.due_date)}` : ''} · ${escapeHtml(o.items_summary || `${o.item_count || 0} items`)}</div>
                            </div>
                            <div style="text-align:right;white-space:nowrap;">
                              <strong>${fmtCurrencyExact(o.total_amount)}</strong>
                              ${(Number(o.balance_due) || 0) > 0 ? `<div class="admin-unit-sub" style="color:#b91c1c;">Due ${fmtCurrencyExact(o.balance_due)}</div>` : ''}
                            </div>
                          </div>
                        `
                        )
                        .join('')}
                    </div>`
                  : `<div class="admin-unit-sub">No synced EZRentOut orders linked to this account yet.</div>`
              }
            </div>

            <!-- Linked Deals & Website Leads -->
            ${
              accDeals.length || accLeads.length
                ? `
                <div class="crm-drawer-section">
                  <div class="crm-drawer-sec-head">
                    <h4>Pipeline Deals (${accDeals.length}) &amp; Website Leads (${accLeads.length})</h4>
                  </div>
                  <div class="crm-mini-list">
                    ${accDeals.map((d) => `<div class="crm-mini-row"><div><strong>Deal: ${escapeHtml(d.title)}</strong><div class="admin-unit-sub">${escapeHtml(d.stage)} · ${escapeHtml(d.equipment_interest || '')}</div></div><strong>${fmtCurrency(d.estimated_value)}</strong></div>`).join('')}
                    ${accLeads.map((l) => `<div class="crm-mini-row"><div><strong>Web ${escapeHtml(l.lead_type)}: ${escapeHtml(l.equipment_title || 'General')}</strong><div class="admin-unit-sub">${escapeHtml(l.created_at || '')} · ${escapeHtml(l.status)}</div></div></div>`).join('')}
                  </div>
                </div>
              `
                : ''
            }

            <!-- Account Follow-Up Tasks -->
            <div class="crm-drawer-section">
              <div class="crm-drawer-sec-head">
                <h4>Follow-Up Tasks (${accTasks.length})</h4>
              </div>
              <form id="crm-drawer-task-form" class="crm-inline-form" data-acc-id="${acc.id}">
                <input type="text" name="title" class="ds-input" placeholder="Add reminder (e.g. Call about spring excavator rental)…" required />
                <input type="date" name="due_date" class="ds-input" style="max-width:155px;" />
                <button type="submit" class="admin-btn admin-btn--dark admin-btn--sm">Add</button>
              </form>
              <div class="crm-tasks-list" style="margin-top:8px;">
                ${
                  accTasks.length
                    ? accTasks
                        .map(
                          (t) => `
                          <div class="crm-task-item ${t.status === 'Completed' ? 'is-done' : ''}">
                            <input type="checkbox" class="crm-task-check" data-toggle-task="${t.id}" ${t.status === 'Completed' ? 'checked' : ''} />
                            <div class="crm-task-main">
                              <strong>${escapeHtml(t.title)}</strong>
                              <div class="crm-task-meta">${t.due_date ? `Due ${escapeHtml(t.due_date)}` : 'No due date'} · ${escapeHtml((t.assigned_to || '').split('@')[0])}</div>
                            </div>
                          </div>
                        `
                        )
                        .join('')
                    : `<div class="admin-unit-sub">No follow-up tasks on this account.</div>`
                }
              </div>
            </div>

            <!-- Account Internal Notes & Call Logs -->
            <div class="crm-drawer-section">
              <div class="crm-drawer-sec-head">
                <h4>Call Logs &amp; Internal Notes (${accNotes.length})</h4>
              </div>
              <form id="crm-drawer-note-form" class="crm-quick-note-form" data-acc-id="${acc.id}">
                <div class="crm-quick-note-row">
                  <select name="activity_type" class="admin-select analytics-select-sm">
                    <option value="Call">Call Log</option>
                    <option value="Note">Internal Note</option>
                    <option value="Email">Email</option>
                    <option value="Quote Sent">Quote Sent</option>
                    <option value="Site Visit">Site Visit</option>
                  </select>
                  <input type="text" name="body" class="ds-input" placeholder="Record call outcome or internal note…" required />
                  <button type="submit" class="admin-btn admin-btn--dark admin-btn--sm">Log</button>
                </div>
              </form>
              <div class="crm-notes-feed" style="margin-top:8px;">
                ${
                  accNotes.length
                    ? accNotes
                        .map(
                          (n) => `
                          <div class="crm-note-item">
                            <div class="crm-note-head">
                              <div><span class="crm-act-badge">${escapeHtml(n.activity_type)}</span> <strong>${escapeHtml(n.author_name || n.author_email)}</strong></div>
                              <span>${escapeHtml(fmtRelTime(n.created_at))}</span>
                            </div>
                            <div class="crm-note-body">${escapeHtml(n.body)}</div>
                          </div>
                        `
                        )
                        .join('')
                    : `<div class="admin-unit-sub">No notes recorded for this account yet.</div>`
                }
              </div>
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // MODALS (NEW ACCOUNT, NEW/EDIT DEAL, NEW TASK) — REUSES #admin-eq-modal
  // -------------------------------------------------------------------------
  function openNewAccountModal(ctx) {
    const { adminFetch, reloadCrm, showToast } = ctx;
    const dlg = document.getElementById('admin-eq-modal');
    const titleEl = document.getElementById('admin-eq-modal-title');
    const bodyEl = document.getElementById('admin-eq-modal-body');
    if (!dlg || !bodyEl) return;

    titleEl.textContent = 'Add Local CRM Account';
    bodyEl.innerHTML = `
      <p style="margin-top:0;font-size:13px;color:#64748b;">Stored locally in your Admin Portal CRM (never written back to EZRentOut).</p>
      <form id="crm-create-account-form">
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Account / Company Name *</label>
            <input type="text" name="name" class="ds-input" required placeholder="e.g. Kennebec Earthworks LLC" />
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Account Type</label>
            <select name="account_type" class="ds-select">
              <option value="Business">B2B Business</option>
              <option value="Individual">Individual Customer</option>
              <option value="Contact">Business Contact</option>
            </select>
          </div>
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Email</label>
            <input type="email" name="email" class="ds-input" placeholder="dispatch@contractor.com" />
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Phone</label>
            <input type="tel" name="phone" class="ds-input" placeholder="(207) 555-0199" />
          </div>
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">City</label>
            <input type="text" name="city" class="ds-input" placeholder="Augusta" />
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Preferred Branch</label>
            <select name="preferred_branch" class="ds-select">
              <option value="Manchester">Manchester</option>
              <option value="Hermon">Hermon</option>
            </select>
          </div>
        </div>
        <div class="ds-form-group">
          <label class="admin-field-label">CRM Tags (comma-separated)</label>
          <input type="text" name="custom_tags" class="ds-input" placeholder="Prospect, Excavation, Spring 2027" />
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
          <button type="button" class="admin-btn" id="crm-modal-cancel">Cancel</button>
          <button type="submit" class="admin-btn admin-btn--primary">Create Account</button>
        </div>
      </form>
    `;
    dlg.showModal();
    document.getElementById('crm-modal-cancel').addEventListener('click', () => dlg.close());
    document.getElementById('crm-create-account-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      const res = await adminFetch('/api/admin/crm/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) {
        dlg.close();
        await reloadCrm();
        showToast('CRM account added.');
      } else {
        showToast(d.error || 'Could not create account.', true);
      }
    });
  }

  function openDealModal(ctx, existingDeal = null, prefill = {}) {
    const { state, adminFetch, reloadCrm, showToast, escapeHtml } = ctx;
    const dlg = document.getElementById('admin-eq-modal');
    const titleEl = document.getElementById('admin-eq-modal-title');
    const bodyEl = document.getElementById('admin-eq-modal-body');
    if (!dlg || !bodyEl) return;

    const accounts = (state.adminCrm && state.adminCrm.accounts) || [];
    const reps = state.adminAllowedEmails || [];
    const d = existingDeal || prefill || {};
    titleEl.textContent = existingDeal ? `Edit Deal #${existingDeal.id}` : 'New Sales Pipeline Deal';

    bodyEl.innerHTML = `
      <form id="crm-deal-form">
        <div class="ds-form-group">
          <label class="admin-field-label">Deal / Rental Opportunity Title *</label>
          <input type="text" name="title" class="ds-input" required placeholder="e.g. 2-Week Excavator + Skid Steer Package" value="${escapeHtml(d.title || '')}" />
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Linked CRM Account</label>
            <select name="account_id" class="ds-select">
              <option value="">None / Walk-in</option>
              ${accounts.slice(0, 200).map((a) => `<option value="${a.id}" ${String(d.account_id || '') === String(a.id) ? 'selected' : ''}>${escapeHtml(a.name)}</option>`).join('')}
            </select>
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Pipeline Stage</label>
            <select name="stage" class="ds-select">
              ${DEAL_STAGES.map((st) => `<option value="${escapeHtml(st.key)}" ${(d.stage || 'New Lead') === st.key ? 'selected' : ''}>${escapeHtml(st.key)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Estimated Value ($)</label>
            <input type="number" step="1" min="0" name="estimated_value" class="ds-input" placeholder="2500" value="${escapeHtml(d.estimated_value ?? '')}" />
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Expected Close / Start Date</label>
            <input type="date" name="expected_close_date" class="ds-input" value="${escapeHtml(d.expected_close_date || '')}" />
          </div>
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Contact Name</label>
            <input type="text" name="contact_name" class="ds-input" value="${escapeHtml(d.contact_name || '')}" />
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Company Name</label>
            <input type="text" name="company_name" class="ds-input" value="${escapeHtml(d.company_name || '')}" />
          </div>
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Equipment / Category Needed</label>
            <input type="text" name="equipment_interest" class="ds-input" placeholder="e.g. Compact Track Loader + Brush Cutter" value="${escapeHtml(d.equipment_interest || '')}" />
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Branch</label>
            <select name="branch" class="ds-select">
              <option value="Manchester" ${(d.branch || 'Manchester') === 'Manchester' ? 'selected' : ''}>Manchester</option>
              <option value="Hermon" ${d.branch === 'Hermon' ? 'selected' : ''}>Hermon</option>
            </select>
          </div>
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Assigned Rep</label>
            <select name="assigned_to" class="ds-select">
              ${reps.map((r) => `<option value="${escapeHtml(r)}" ${(d.assigned_to || state.adminUser?.email) === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Source</label>
            <select name="source" class="ds-select">
              ${['Website', 'EZRentOut Repeat', 'Phone Call', 'Walk-In', 'Referral'].map((s) => `<option value="${s}" ${(d.source || 'Website') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="ds-form-group">
          <label class="admin-field-label">Notes</label>
          <textarea name="notes" class="ds-textarea" rows="3" placeholder="Delivery notes, duration, pricing details…">${escapeHtml(d.notes || '')}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
          <button type="button" class="admin-btn" id="crm-modal-cancel">Cancel</button>
          <button type="submit" class="admin-btn admin-btn--primary">${existingDeal ? 'Save Deal' : 'Create Deal'}</button>
        </div>
      </form>
    `;
    dlg.showModal();
    document.getElementById('crm-modal-cancel').addEventListener('click', () => dlg.close());
    document.getElementById('crm-deal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      if (d.lead_id) payload.lead_id = d.lead_id;
      const url = existingDeal ? `/api/admin/crm/deals/${existingDeal.id}` : '/api/admin/crm/deals';
      const method = existingDeal ? 'PATCH' : 'POST';
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) {
        dlg.close();
        state.adminCrmSubTab = 'pipeline';
        await reloadCrm();
        showToast(existingDeal ? 'Deal updated.' : 'Deal added to pipeline.');
      } else {
        showToast(out.error || 'Could not save deal.', true);
      }
    });
  }

  function openNewTaskModal(ctx) {
    const { state, adminFetch, reloadCrm, showToast, escapeHtml } = ctx;
    const dlg = document.getElementById('admin-eq-modal');
    const titleEl = document.getElementById('admin-eq-modal-title');
    const bodyEl = document.getElementById('admin-eq-modal-body');
    if (!dlg || !bodyEl) return;

    const accounts = (state.adminCrm && state.adminCrm.accounts) || [];
    const reps = state.adminAllowedEmails || [];
    titleEl.textContent = 'New Follow-Up Task';
    bodyEl.innerHTML = `
      <form id="crm-create-task-form">
        <div class="ds-form-group">
          <label class="admin-field-label">Task / Reminder *</label>
          <input type="text" name="title" class="ds-input" required placeholder="e.g. Call contractor back with weekly CTL rate" />
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Due Date</label>
            <input type="date" name="due_date" class="ds-input" value="${new Date().toISOString().slice(0, 10)}" />
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Priority</label>
            <select name="priority" class="ds-select">
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
        <div class="ds-form-row-2">
          <div class="ds-form-group">
            <label class="admin-field-label">Assign To</label>
            <select name="assigned_to" class="ds-select">
              ${reps.map((r) => `<option value="${escapeHtml(r)}" ${state.adminUser?.email === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>
          <div class="ds-form-group">
            <label class="admin-field-label">Linked Account (optional)</label>
            <select name="account_id" class="ds-select">
              <option value="">General / Unlinked</option>
              ${accounts.slice(0, 200).map((a) => `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="ds-form-group">
          <label class="admin-field-label">Notes</label>
          <textarea name="notes" class="ds-textarea" rows="2" placeholder="Optional details…"></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
          <button type="button" class="admin-btn" id="crm-modal-cancel">Cancel</button>
          <button type="submit" class="admin-btn admin-btn--primary">Create Task</button>
        </div>
      </form>
    `;
    dlg.showModal();
    document.getElementById('crm-modal-cancel').addEventListener('click', () => dlg.close());
    document.getElementById('crm-create-task-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      const res = await adminFetch('/api/admin/crm/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) {
        dlg.close();
        state.adminCrmSubTab = 'tasks';
        await reloadCrm();
        showToast('Follow-up task created.');
      } else {
        showToast(d.error || 'Could not create task.', true);
      }
    });
  }

  function exportAccountsCsv(accounts) {
    const headers = [
      'id', 'source', 'account_type', 'name', 'company_name', 'email', 'phone',
      'city', 'state', 'tier', 'lifetime_spend', 'open_balance', 'order_count',
      'active_order_count', 'last_order_date', 'assigned_rep', 'preferred_branch', 'custom_tags'
    ];
    const rows = [headers.join(',')];
    for (const a of accounts) {
      rows.push(headers.map((h) => `"${String(a[h] ?? '').replace(/"/g, '""')}"`).join(','));
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mer-crm-accounts-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // =========================================================================
  // EVENT BINDINGS (100% CSP COMPLIANT)
  // =========================================================================
  function bindCrmEvents(root, ctx) {
    const { state, leads, adminFetch, rerender, reloadCrm, triggerSync, showToast } = ctx;
    const crm = state.adminCrm || {};
    const accounts = crm.accounts || [];
    const deals = crm.deals || [];

    // Sub-tab switching
    document.querySelectorAll('[data-crm-subtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminCrmSubTab = btn.getAttribute('data-crm-subtab');
        rerender();
      });
    });

    // KPI shortcuts
    document.querySelectorAll('[data-crm-kpi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.getAttribute('data-crm-kpi');
        if (k === 'customers') {
          state.adminCrmSubTab = 'customers';
          state.adminCrmTierFilter = '';
        } else if (k === 'at-risk') {
          state.adminCrmSubTab = 'customers';
          state.adminCrmTierFilter = 'reengage';
        } else if (k === 'pipeline') {
          state.adminCrmSubTab = 'pipeline';
        } else if (k === 'tasks') {
          state.adminCrmSubTab = 'tasks';
          state.adminCrmTaskFilter = 'open';
        } else if (k === 'orders') {
          state.adminCrmSubTab = 'orders';
          state.adminCrmOrdersMode = 'orders';
          state.adminCrmOrderStatus = '';
        } else if (k === 'active-orders') {
          state.adminCrmSubTab = 'orders';
          state.adminCrmOrdersMode = 'orders';
          state.adminCrmOrderStatus = 'Rented Out';
        }
        rerender();
      });
    });

    // Quick create buttons
    const newAccBtn = document.getElementById('crm-new-account-btn');
    if (newAccBtn) newAccBtn.addEventListener('click', () => openNewAccountModal(ctx));
    const newDealBtn = document.getElementById('crm-new-deal-btn');
    if (newDealBtn) newDealBtn.addEventListener('click', () => openDealModal(ctx, null, {}));
    const newTaskBtn = document.getElementById('crm-new-task-btn');
    if (newTaskBtn) newTaskBtn.addEventListener('click', () => openNewTaskModal(ctx));

    // Sync & Connection Test buttons
    ['crm-sync-now-btn', 'crm-sync-now-btn-2'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn && triggerSync) {
        btn.addEventListener('click', () => triggerSync('manual'));
      }
    });

    ['crm-test-conn-btn', 'crm-test-conn-btn-2'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const orig = btn.textContent;
        btn.textContent = 'Testing…';
        const outEl = document.getElementById('crm-conn-test-result');
        try {
          const res = await adminFetch('/api/admin/crm/test-connection', { method: 'POST' });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.ok) {
            const detail = data.summaryText || `${data.customersFound || 0} customers`;
            const msg = `✓ Read-only GET verified for ${data.subdomain}.ezrentout.com — ${detail}${data.rateRemaining ? ` · ${data.rateRemaining} API calls remaining` : ''}.`;
            if (outEl) {
              outEl.style.color = '#166534';
              outEl.textContent = msg;
            }
            showToast(msg);
          } else {
            const err = data.error || 'Connection test failed.';
            if (outEl) {
              outEl.style.color = '#b91c1c';
              outEl.textContent = err;
            }
            showToast(err, true);
          }
        } catch {
          showToast('Network error testing EZRentOut connection.', true);
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });

    const fleetToggle = document.getElementById('crm-apply-fleet-toggle');
    if (fleetToggle) {
      fleetToggle.addEventListener('change', (e) => {
        state.adminCrmApplyFleet = e.target.checked;
      });
    }

    // Customers filters
    const accSearch = document.getElementById('crm-account-search');
    if (accSearch) {
      accSearch.addEventListener('input', (e) => {
        state.adminCrmSearch = e.target.value;
        rerender();
        const next = document.getElementById('crm-account-search');
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    }
    const typeF = document.getElementById('crm-type-filter');
    if (typeF) typeF.addEventListener('change', (e) => { state.adminCrmTypeFilter = e.target.value; rerender(); });
    const tierF = document.getElementById('crm-tier-filter');
    if (tierF) tierF.addEventListener('change', (e) => { state.adminCrmTierFilter = e.target.value; rerender(); });
    const sortS = document.getElementById('crm-sort-select');
    if (sortS) sortS.addEventListener('change', (e) => { state.adminCrmSort = e.target.value; rerender(); });

    const expAccBtn = document.getElementById('crm-export-accounts-btn');
    if (expAccBtn) {
      expAccBtn.addEventListener('click', () => {
        exportAccountsCsv(accounts);
        showToast(`Exported ${accounts.length} CRM accounts to CSV.`);
      });
    }

    // Open Customer 360° drawer
    document.querySelectorAll('[data-open-account]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        state.adminCrmSelectedAccountId = el.getAttribute('data-open-account');
        rerender();
      });
    });

    // Close drawer
    const closeDrawer = () => {
      state.adminCrmSelectedAccountId = null;
      rerender();
    };
    const drawerClose = document.getElementById('crm-drawer-close');
    if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
    const backdrop = document.getElementById('crm-drawer-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeDrawer();
      });
    }

    // Drawer metadata form
    const metaForm = document.getElementById('crm-drawer-meta-form');
    if (metaForm) {
      metaForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const accId = metaForm.getAttribute('data-acc-id');
        const payload = Object.fromEntries(new FormData(metaForm).entries());
        const res = await adminFetch(`/api/admin/crm/accounts/${accId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          await reloadCrm();
          showToast('Saved local CRM account settings.');
        } else {
          showToast('Could not save settings.', true);
        }
      });
    }

    const drawerNewDeal = document.getElementById('crm-drawer-new-deal-btn');
    if (drawerNewDeal) {
      drawerNewDeal.addEventListener('click', () => {
        const accId = drawerNewDeal.getAttribute('data-acc-id');
        const acc = accounts.find((a) => String(a.id) === String(accId));
        openDealModal(ctx, null, {
          account_id: acc ? acc.id : '',
          title: acc ? `${acc.name} — Equipment Rental` : '',
          company_name: acc ? acc.company_name || acc.name : '',
          contact_name: acc ? acc.name : '',
          branch: acc ? acc.preferred_branch || 'Manchester' : 'Manchester',
          source: acc && String(acc.source || '').startsWith('ezrentout_') ? 'EZRentOut Repeat' : 'Website'
        });
      });
    }

    const drawerDelAcc = document.getElementById('crm-drawer-delete-acc-btn');
    if (drawerDelAcc) {
      drawerDelAcc.addEventListener('click', async () => {
        if (!confirm('Delete this local CRM account?')) return;
        const accId = drawerDelAcc.getAttribute('data-acc-id');
        const res = await adminFetch(`/api/admin/crm/accounts/${accId}`, { method: 'DELETE' });
        if (res.ok) {
          state.adminCrmSelectedAccountId = null;
          await reloadCrm();
          showToast('Local CRM account removed.');
        } else {
          const d = await res.json().catch(() => ({}));
          showToast(d.error || 'Could not delete account.', true);
        }
      });
    }

    // Drawer quick task & note
    const drawerTaskForm = document.getElementById('crm-drawer-task-form');
    if (drawerTaskForm) {
      drawerTaskForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(drawerTaskForm).entries());
        payload.account_id = drawerTaskForm.getAttribute('data-acc-id');
        const res = await adminFetch('/api/admin/crm/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          await reloadCrm();
          showToast('Task added to account.');
        }
      });
    }

    const drawerNoteForm = document.getElementById('crm-drawer-note-form');
    if (drawerNoteForm) {
      drawerNoteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(drawerNoteForm).entries());
        payload.account_id = drawerNoteForm.getAttribute('data-acc-id');
        const res = await adminFetch('/api/admin/crm/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          await reloadCrm();
          showToast('Activity logged.');
        }
      });
    }

    // Pipeline stage switches, edits, deletes & lead promotion
    document.querySelectorAll('[data-deal-stage]').forEach((sel) => {
      sel.addEventListener('change', async (e) => {
        const dealId = sel.getAttribute('data-deal-stage');
        const res = await adminFetch(`/api/admin/crm/deals/${dealId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stage: e.target.value })
        });
        if (res.ok) {
          await reloadCrm();
          showToast(`Deal moved to ${e.target.value}.`);
        }
      });
    });

    document.querySelectorAll('[data-edit-deal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dealId = btn.getAttribute('data-edit-deal');
        const deal = deals.find((d) => String(d.id) === String(dealId));
        if (deal) openDealModal(ctx, deal, {});
      });
    });

    document.querySelectorAll('[data-delete-deal]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this pipeline deal?')) return;
        const dealId = btn.getAttribute('data-delete-deal');
        const res = await adminFetch(`/api/admin/crm/deals/${dealId}`, { method: 'DELETE' });
        if (res.ok) {
          await reloadCrm();
          showToast('Deal deleted.');
        }
      });
    });

    document.querySelectorAll('[data-promote-lead]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const leadId = btn.getAttribute('data-promote-lead');
        const lead = (leads || []).find((l) => String(l.id) === String(leadId));
        if (!lead) return;
        openDealModal(ctx, null, {
          lead_id: lead.id,
          title: `${lead.first_name || ''} ${lead.last_name || ''} — ${lead.equipment_title || lead.lead_type || 'Rental Inquiry'}`.trim(),
          contact_name: `${lead.first_name || ''} ${lead.last_name || ''}`.trim(),
          email: lead.email || '',
          phone: lead.phone || '',
          equipment_interest: lead.equipment_title || '',
          branch: lead.location_preference || 'Manchester',
          source: 'Website',
          notes: lead.comments || ''
        });
      });
    });

    // Tasks filters, toggle, delete & quick note form
    document.querySelectorAll('[data-task-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminCrmTaskFilter = btn.getAttribute('data-task-filter');
        rerender();
      });
    });

    document.querySelectorAll('[data-toggle-task]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const taskId = cb.getAttribute('data-toggle-task');
        const res = await adminFetch(`/api/admin/crm/tasks/${taskId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: cb.checked ? 'Completed' : 'Open' })
        });
        if (res.ok) {
          await reloadCrm();
          showToast(cb.checked ? 'Task completed.' : 'Task reopened.');
        }
      });
    });

    document.querySelectorAll('[data-delete-task]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const taskId = btn.getAttribute('data-delete-task');
        const res = await adminFetch(`/api/admin/crm/tasks/${taskId}`, { method: 'DELETE' });
        if (res.ok) {
          await reloadCrm();
          showToast('Task deleted.');
        }
      });
    });

    const quickNoteForm = document.getElementById('crm-quick-note-form');
    if (quickNoteForm) {
      quickNoteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(quickNoteForm).entries());
        const res = await adminFetch('/api/admin/crm/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          await reloadCrm();
          showToast('Activity logged.');
        }
      });
    }

    document.querySelectorAll('[data-delete-note]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const noteId = btn.getAttribute('data-delete-note');
        const res = await adminFetch(`/api/admin/crm/notes/${noteId}`, { method: 'DELETE' });
        if (res.ok) {
          await reloadCrm();
          showToast('Note removed.');
        }
      });
    });

    // Orders & Live Assets filters
    document.querySelectorAll('[data-crm-orders-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminCrmOrdersMode = btn.getAttribute('data-crm-orders-mode');
        state.adminCrmOrderStatus = '';
        rerender();
      });
    });

    const ordSearch = document.getElementById('crm-order-search');
    if (ordSearch) {
      ordSearch.addEventListener('input', (e) => {
        state.adminCrmOrderSearch = e.target.value;
        rerender();
        const next = document.getElementById('crm-order-search');
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    }
    const ordStatus = document.getElementById('crm-order-status');
    if (ordStatus) {
      ordStatus.addEventListener('change', (e) => {
        state.adminCrmOrderStatus = e.target.value;
        rerender();
      });
    }
  }

  window.MERAdminCRM = {
    renderCrmTab,
    bindCrmEvents,
    runChunkedEzrSync,
    openDealModal
  };
})();
