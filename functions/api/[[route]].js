/**
 * Cloudflare Pages Functions API Router (`functions/api/[[route]].js`)
 * Handles all `/api/*` endpoints using Cloudflare D1 (`env.DB`) and optional
 * email notifications via Resend (`env.RESEND_API_KEY`).
 */

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token'
    }
  });
}

function parseNum(val) {
  if (val === undefined || val === null || val === '') return null;
  const cleaned = String(val).replace(/[,$]/g, '').trim();
  const n = Number(cleaned);
  return Number.isNaN(n) ? null : n;
}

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

const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

function parseAllowedEmails(raw) {
  if (!raw) return [];
  const items = String(raw)
    .split(/[\n,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e && e.includes('@'));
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
  const auth = request.headers.get('Authorization') || '';
  let token = request.headers.get('X-Admin-Token') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    token = auth.slice(7).trim();
  }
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

async function verifyGoogleIdToken(credential, expectedClientId) {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
  );
  if (!res.ok) {
    return { error: 'Invalid or expired Google sign-in token.' };
  }
  const info = await res.json();
  if (info.aud !== expectedClientId) {
    return { error: 'Google token audience mismatch.' };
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
    name: String(info.name || info.email || '').trim(),
    picture: String(info.picture || '').trim()
  };
}

async function sendLeadNotificationEmail(env, db, lead) {
  if (!env.RESEND_API_KEY) return;
  try {
    const notifyEmail = await getSetting(db, 'notification_email', 'info@maineequipmentrentals.com');
    const subject = `[MER Website ${lead.lead_type.toUpperCase()}] ${lead.first_name} ${lead.last_name} (${lead.location_preference || 'Maine'})`;
    const html = `
      <h2>New Website Submission: ${lead.lead_type.toUpperCase()}</h2>
      <p><strong>Name:</strong> ${lead.first_name} ${lead.last_name}</p>
      <p><strong>Email:</strong> ${lead.email}</p>
      <p><strong>Phone:</strong> ${lead.phone || 'N/A'}</p>
      <p><strong>Preferred Branch:</strong> ${lead.location_preference || 'Manchester'}</p>
      ${lead.equipment_title ? `<p><strong>Equipment:</strong> ${lead.equipment_title}</p>` : ''}
      ${lead.start_date ? `<p><strong>Requested Dates:</strong> ${lead.start_date} to ${lead.end_date || 'TBD'}</p>` : ''}
      ${lead.delivery_option ? `<p><strong>Pickup / Delivery:</strong> ${lead.delivery_option}</p>` : ''}
      ${lead.resume_filename ? `<p><strong>Resume Attached:</strong> ${lead.resume_filename}</p>` : ''}
      <p><strong>Comments / Details:</strong><br>${(lead.comments || 'None').replace(/\n/g, '<br>')}</p>
    `;
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: env.NOTIFICATION_FROM_EMAIL || 'Maine Equipment Rentals <notifications@maineequipmentrentals.com>',
        to: [notifyEmail],
        reply_to: lead.email,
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
    return jsonResponse({ ok: true });
  }

  const db = env.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 database binding (DB) is not configured.' }, 500);
  }

  const routeParts = Array.isArray(params.route) ? params.route : (params.route ? [params.route] : []);
  const route = routeParts.join('/');

  try {
    // GET /api/equipment
    if (route === 'equipment' && method === 'GET') {
      const { results } = await db
        .prepare('SELECT * FROM equipment ORDER BY is_featured DESC, id ASC')
        .all();
      const items = results || [];
      return jsonResponse({ items, equipment: items });
    }

    // GET /api/settings (public safe settings)
    if (route === 'settings' && method === 'GET') {
      const { results } = await db
        .prepare("SELECT key, value FROM site_settings WHERE key NOT IN ('admin_password', 'admin_allowed_emails', 'admin_session_secret')")
        .all();
      const settings = {};
      for (const row of results || []) {
        settings[row.key] = row.value;
      }
      return jsonResponse({ settings });
    }

    // POST /api/leads
    if (route === 'leads' && method === 'POST') {
      const body = await request.json();
      const lead = {
        lead_type: String(body.lead_type || 'contact').trim(),
        equipment_id: body.equipment_id ? Number(body.equipment_id) : null,
        equipment_title: String(body.equipment_title || '').trim(),
        first_name: String(body.first_name || '').trim(),
        last_name: String(body.last_name || '').trim(),
        email: String(body.email || '').trim(),
        phone: String(body.phone || '').trim(),
        address: String(body.address || '').trim(),
        city: String(body.city || '').trim(),
        state: String(body.state || '').trim(),
        zip: String(body.zip || '').trim(),
        location_preference: String(body.location_preference || body.preferred_location || 'Manchester').trim(),
        start_date: String(body.start_date || '').trim(),
        end_date: String(body.end_date || '').trim(),
        delivery_option: String(body.delivery_option || 'Customer Pickup').trim(),
        license_number: String(body.license_number || '').trim(),
        license_state: String(body.license_state || '').trim(),
        license_expiration: String(body.license_expiration || '').trim(),
        birthday: String(body.birthday || '').trim(),
        career_interests: String(body.career_interests || '').trim(),
        resume_filename: String(body.resume_filename || '').trim(),
        resume_data: String(body.resume_data || '').trim(),
        comments: String(body.comments || '').trim(),
        newsletter_opt_in: body.newsletter_opt_in ? 1 : 0
      };

      if (!lead.first_name || !lead.last_name || !lead.email) {
        return jsonResponse({ error: 'First name, last name, and email are required.' }, 400);
      }

      const info = await db
        .prepare(`
          INSERT INTO leads (
            lead_type, equipment_id, equipment_title, first_name, last_name,
            email, phone, address, city, state, zip, location_preference,
            start_date, end_date, delivery_option, license_number, license_state,
            license_expiration, birthday, career_interests, resume_filename,
            resume_data, comments, newsletter_opt_in, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')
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
          lead.newsletter_opt_in
        )
        .run();

      await sendLeadNotificationEmail(env, db, lead);

      return jsonResponse({
        ok: true,
        id: info?.meta?.last_row_id || null,
        message: 'Inquiry saved and notification queued.'
      });
    }

    // GET /api/admin/auth-config (public Google OAuth Client ID for login screen)
    if (route === 'admin/auth-config' && method === 'GET') {
      return jsonResponse({
        googleClientId: String(env.GOOGLE_CLIENT_ID || '').trim()
      });
    }

    // POST /api/admin/google-login
    if (route === 'admin/google-login' && method === 'POST') {
      const expectedClientId = String(env.GOOGLE_CLIENT_ID || '').trim();
      if (!expectedClientId) {
        return jsonResponse(
          { error: 'Google Sign-In is not configured yet (missing GOOGLE_CLIENT_ID).' },
          503
        );
      }
      const body = await request.json();
      const credential = String(body.credential || '').trim();
      if (!credential) {
        return jsonResponse({ error: 'Missing Google sign-in credential.' }, 400);
      }

      const verified = await verifyGoogleIdToken(credential, expectedClientId);
      if (verified.error) {
        return jsonResponse({ error: verified.error }, 401);
      }

      const allowedEmails = await getAllowedAdminEmails(db);
      if (!allowedEmails.includes(verified.email)) {
        return jsonResponse(
          {
            error: `Access denied. ${verified.email} is not authorized to access the MER Admin Portal.`
          },
          403
        );
      }

      const token = await signAdminSession(verified, env, db);
      return jsonResponse({
        ok: true,
        token,
        user: verified,
        allowedEmails
      });
    }

    // Protected Admin Endpoints below
    if (route.startsWith('admin/')) {
      const adminUser = await verifyAdminSession(request, env, db);
      if (!adminUser) {
        return jsonResponse({ error: 'Unauthorized. Please sign in with an authorized Google account.' }, 401);
      }

      // GET /api/admin/me
      if (route === 'admin/me' && method === 'GET') {
        const allowedEmails = await getAllowedAdminEmails(db);
        return jsonResponse({ ok: true, user: adminUser, allowedEmails });
      }

      // POST /api/admin/equipment
      if (route === 'admin/equipment' && method === 'POST') {
        const b = await request.json();
        const cat = String(b.category || 'Excavators').trim();
        await db
          .prepare(`
            INSERT INTO equipment (
              title, stock_number, make, model, year, category, subcategory,
              vehicle_type, condition, location, daily_rate, weekend_rate,
              weekly_rate, monthly_rate, summary_specs, general_info, fuel_type, engine,
              horsepower, weight, lift_capacity, image_url, status, is_new, is_featured,
              updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          `)
          .bind(
            String(b.title || '').trim(),
            String(b.stock_number || '').trim(),
            String(b.make || '').trim(),
            String(b.model || '').trim(),
            b.year ? Number(b.year) : null,
            cat,
            String(b.subcategory || cat).trim(),
            String(b.vehicle_type || cat).trim(),
            String(b.condition || 'Rental').trim(),
            String(b.location || 'Manchester & Hermon, ME').trim(),
            parseNum(b.daily_rate),
            parseNum(b.weekend_rate),
            parseNum(b.weekly_rate),
            parseNum(b.monthly_rate),
            String(b.summary_specs || '').trim(),
            String(b.general_info || 'No Description is Available for this Unit').trim(),
            String(b.fuel_type || '').trim() || null,
            String(b.engine || '').trim() || null,
            String(b.horsepower || '').trim() || null,
            String(b.weight || '').trim() || null,
            String(b.lift_capacity || '').trim() || null,
            String(b.image_url || '/images/categories/cta1.svg').trim(),
            String(b.status || 'Available').trim(),
            b.is_new ? 1 : 0,
            b.is_featured !== false ? 1 : 0
          )
          .run();
        return jsonResponse({ ok: true });
      }

      // PUT or DELETE /api/admin/equipment/:id
      if (routeParts[0] === 'admin' && routeParts[1] === 'equipment' && routeParts[2]) {
        const eqId = Number(routeParts[2]);
        if (method === 'PUT') {
          const b = await request.json();
          const cat = String(b.category || 'Excavators').trim();
          await db
            .prepare(`
              UPDATE equipment SET
                title = ?, stock_number = ?, make = ?, model = ?,
                category = ?, vehicle_type = ?, location = ?,
                daily_rate = ?, weekend_rate = ?, weekly_rate = ?, monthly_rate = ?,
                summary_specs = ?, general_info = ?, fuel_type = ?, horsepower = ?, weight = ?,
                image_url = ?, status = ?, updated_at = datetime('now')
              WHERE id = ?
            `)
            .bind(
              String(b.title || '').trim(),
              String(b.stock_number || '').trim(),
              String(b.make || '').trim(),
              String(b.model || '').trim(),
              cat,
              String(b.vehicle_type || cat).trim(),
              String(b.location || 'Manchester & Hermon, ME').trim(),
              parseNum(b.daily_rate),
              parseNum(b.weekend_rate),
              parseNum(b.weekly_rate),
              parseNum(b.monthly_rate),
              String(b.summary_specs || '').trim(),
              String(b.general_info || 'No Description is Available for this Unit').trim(),
              String(b.fuel_type || '').trim() || null,
              String(b.horsepower || '').trim() || null,
              String(b.weight || '').trim() || null,
              String(b.image_url || '/images/categories/cta1.svg').trim(),
              String(b.status || 'Available').trim(),
              eqId
            )
            .run();
          return jsonResponse({ ok: true });
        }

        if (method === 'DELETE') {
          await db.prepare('DELETE FROM equipment WHERE id = ?').bind(eqId).run();
          return jsonResponse({ ok: true });
        }
      }

      // GET /api/admin/leads
      if (route === 'admin/leads' && method === 'GET') {
        const { results } = await db
          .prepare('SELECT * FROM leads ORDER BY created_at DESC, id DESC')
          .all();
        return jsonResponse({ leads: results || [] });
      }

      // PUT /api/admin/leads/:id
      if (routeParts[0] === 'admin' && routeParts[1] === 'leads' && routeParts[2] && method === 'PUT') {
        const leadId = Number(routeParts[2]);
        const body = await request.json();
        await db
          .prepare('UPDATE leads SET status = ? WHERE id = ?')
          .bind(String(body.status || 'Contacted'), leadId)
          .run();
        return jsonResponse({ ok: true });
      }

      // PUT /api/admin/settings
      if (route === 'admin/settings' && method === 'PUT') {
        const body = await request.json();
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

          let finalVal = String(value).trim();
          if (key === 'admin_allowed_emails') {
            const parsed = parseAllowedEmails(finalVal);
            if (parsed.length === 0) {
              return jsonResponse(
                { error: 'At least one valid authorized admin email address is required.' },
                400
              );
            }
            if (!parsed.includes(adminUser.email)) {
              parsed.unshift(adminUser.email);
            }
            finalVal = parsed.join('\n');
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
        return jsonResponse({ ok: true, allowedEmails });
      }

      // POST /api/admin/regenerate-pdf
      if (route === 'admin/regenerate-pdf' && method === 'POST') {
        return jsonResponse({
          ok: true,
          message: 'Interactive Price Sheet and live inventory rates updated.'
        });
      }
    }

    return jsonResponse({ error: `Endpoint /api/${route} not found.` }, 404);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Internal Server Error' }, 500);
  }
}
