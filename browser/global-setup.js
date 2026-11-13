/**
 * OPS-112 global setup — deterministic REAL seeding for the browser flows.
 *
 * Everything the four flows need is created against the SAME PostgreSQL the
 * backend uses (identical approach to the backend e2e suites: direct INSERT
 * with a RUN marker + marker-scoped teardown), and the probe ticket is
 * created through the REAL backend HTTP API so flow A/D exercise genuinely
 * produced audit rows.
 *
 * Credentials are generated per run, written ONLY to browser/.actors.json
 * (gitignored) and never printed or committed.
 */
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const { Client } = require("pg");
const bcrypt = require("bcryptjs");

const RUN = `OPS112${Date.now().toString(36)}`;
const ARTIFACT = path.join(__dirname, ".actors.json");

const DB = {
  host: process.env.E2E_DB_HOST ?? "127.0.0.1",
  port: Number(process.env.E2E_DB_PORT ?? 5432),
  user: process.env.E2E_DB_USER ?? "migrator",
  password: process.env.E2E_DB_PASSWORD ?? "migrator",
  database: process.env.E2E_DB_NAME ?? "salamat_preflight",
};

const API = process.env.E2E_API_URL ?? "http://127.0.0.1:3300";
const PASSWORD = `Ops112!${Math.random().toString(36).slice(2, 10)}Aa`;
const SUPPORT_ORG_ID = "b3a1d0c5-4e2f-4a97-8b6d-1c0f2e3a4b5c";
const SALT = "14".repeat(16);

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const body = Buffer.concat([typeBuf, data]);
  let crc = 0xffffffff;
  for (let i = 0; i < body.length; i += 1) {
    crc = crcTable[(crc ^ body[i]) & 0xff] ^ (crc >>> 8);
  }
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);
  return Buffer.concat([len, body, crcBuf]);
}

function makeUniquePng(seed) {
  const w = 64;
  const h = 48;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB
  const rowSize = 1 + w * 3;
  const raw = Buffer.alloc(rowSize * h);
  const r = (seed * 53 + 29) % 251;
  const g = (seed * 97 + 61) % 251;
  const b = (seed * 149 + 113) % 251;
  for (let y = 0; y < h; y += 1) {
    const off = y * rowSize;
    raw[off] = 0;
    for (let x = 0; x < w; x += 1) {
      raw[off + 1 + x * 3] = r;
      raw[off + 2 + x * 3] = g;
      raw[off + 3 + x * 3] = b;
    }
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlib.deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

let docSeq = 0;
async function apiJson(pathname, { method = "GET", token, headers = {}, body } = {}) {
  const res = await fetch(`${API}${pathname}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  if (!res.ok) {
    throw new Error(`${method} ${pathname} -> ${res.status}: ${JSON.stringify(json)}`);
  }
  return json;
}

async function verifyProviderViaCanonicalHttp(c, { user, reviewerToken, firstName, lastName, licenseNumber }) {
  await c.query(
    `INSERT INTO auth.provider_registration_channels (user_id, provider_type, channel)
     VALUES ($1, $2, 'panel')
     ON CONFLICT (user_id) DO NOTHING`,
    [user.user_id, user.role],
  );
  const { access_token: providerToken } = await apiJson("/auth/login", {
    method: "POST",
    body: { email: user.email, password: PASSWORD },
  });
  const init = await apiJson("/provider-registration/me", { method: "POST", token: providerToken, body: {} });
  let version = init.version;
  const applicationId = init.application_id;

  const docIds = {};
  for (const dim of ["identity", "credential"]) {
    docSeq += 1;
    const form = new FormData();
    form.append("file", new Blob([makeUniquePng(docSeq + Date.now() % 1000)], { type: "image/png" }), `${dim}.png`);
    const upRes = await fetch(`${API}/provider-registration/me/documents/${dim}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${providerToken}`,
        "if-match": String(version),
      },
      body: form,
    });
    const upJson = await upRes.json();
    if (!upRes.ok) {
      throw new Error(`Upload ${dim} failed (${upRes.status}): ${JSON.stringify(upJson)}`);
    }
    version = upJson.version;
    docIds[dim] = upJson.document.document_id;
  }

  const draft = await apiJson("/provider-registration/me", {
    method: "PATCH",
    token: providerToken,
    body: {
      expected_version: version,
      draft: {
        first_name: firstName,
        last_name: lastName,
        license_number: licenseNumber,
        claims: [
          { dimension: "identity", value: `${firstName} ${lastName}`, document_ids: [docIds.identity] },
          { dimension: "credential", value: licenseNumber, document_ids: [docIds.credential] },
        ],
      },
    },
  });
  version = draft.version;

  const submitted = await apiJson("/provider-registration/me/submit", {
    method: "POST",
    token: providerToken,
    body: { expected_version: version },
  });
  version = submitted.version;

  const underReview = await apiJson(`/admin/provider-reviews/${applicationId}/decisions`, {
    method: "POST",
    token: reviewerToken,
    body: {
      expected_version: version,
      state: "UNDER_REVIEW",
      reason: "Playwright canonical verification started",
      evidence_source: "Playwright uploaded PNG identity and credential documents",
    },
  });
  version = underReview.version;

  const detail = await apiJson(`/admin/provider-reviews/${applicationId}`, { token: reviewerToken });
  const validFrom = new Date(Date.now() - 60_000).toISOString();
  await apiJson(`/admin/provider-reviews/${applicationId}/decisions`, {
    method: "POST",
    token: reviewerToken,
    body: {
      expected_version: version,
      state: "APPROVED",
      reason: "Playwright canonical verification approved",
      evidence_source: "Playwright uploaded PNG identity and credential documents",
      claim_decisions: (detail.claims || []).map((cl) => ({
        claim_id: cl.claim_id,
        expected_version: cl.version,
        status: "verified",
        valid_from: validFrom,
      })),
    },
  });
}

/** Every created row id — persisted so the teardown deletes exactly this run's data. */
const ids = {
  users: [], patients: [], pharmacists: [], orgs: [], pharmacies: [],
  medications: [], patientMeds: [], refills: [], connections: [],
  categories: [], tickets: [],
};

async function client() {
  const c = new Client(DB);
  await c.connect();
  return c;
}

async function seedUser(c, role, firstName) {
  const n = ids.users.length + 1;
  const email = `${RUN.toLowerCase()}-${role}-${n}@verify.local`;
  const phone = `+3295${Date.now().toString().slice(-8)}${String(n).padStart(2, "0")}`;
  const hash = await bcrypt.hash(PASSWORD + SALT, 4);
  const { rows } = await c.query(
    `INSERT INTO auth.users (phone_number, email, password_hash, salt, role, status, onboarding_completed, preferred_language)
     VALUES ($1, $2, $3, $4, $5, 'active', true, 'fa') RETURNING user_id`,
    [phone, email, hash, SALT, role],
  );
  const user_id = rows[0].user_id;
  ids.users.push(user_id);
  return { user_id, email, role, firstName, password: PASSWORD };
}

async function seedPatientProfile(c, user) {
  const patient_id = (
    await c.query(
      `INSERT INTO user_profiles.patients (user_id, first_name, last_name)
       VALUES ($1, $2, 'Ops112') RETURNING patient_id`,
      [user.user_id, user.firstName],
    )
  ).rows[0].patient_id;
  ids.patients.push(patient_id);
  return patient_id;
}

async function main() {
  const c = await client();
  try {
    // ---- support workspace: pinned org + agent membership + category ----
    await c.query(
      `INSERT INTO organization.organization (org_id, kind, name, status)
       VALUES ($1, 'support_team', $2, 'active')
       ON CONFLICT (org_id) DO NOTHING`,
      [SUPPORT_ORG_ID, `${RUN}-support-team`],
    );
    const agent = await seedUser(c, "support", "Sara");
    await c.query(
      `INSERT INTO organization.organization_member (organization_id, user_id, role_in_org, status)
       VALUES ($1, $2, 'agent', 'active')`,
      [SUPPORT_ORG_ID, agent.user_id],
    );
    const category = (
      await c.query(
        `INSERT INTO communication.support_categories (slug, name_fa, enabled)
         VALUES ($1, $2, true) RETURNING id`,
        [`${RUN}-cat`.toLowerCase(), `${RUN} دسته`],
      )
    ).rows[0].id;
    ids.categories.push(category);

    // ---- customer files the probe ticket through the REAL HTTP API ----
    const customer = await seedUser(c, "patient", "Reza");
    await seedPatientProfile(c, customer);

    const ticketSubject = `${RUN} مرورگر تیکت`;
    const login = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: customer.email, password: PASSWORD }),
    });
    if (login.status !== 200) {
      throw new Error(`seed: customer login failed (${login.status})`);
    }
    const { access_token: customerToken } = await login.json();
    const created = await fetch(`${API}/support/tickets`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${customerToken}`,
        "idempotency-key": `${RUN}-ticket`,
      },
      body: JSON.stringify({
        category_id: category,
        subject: ticketSubject,
        initial_message: `${RUN} پیام اولیه بیمار`,
      }),
    });
    const ticketBody = await created.json();
    if (created.status !== 201) {
      throw new Error(`seed: ticket create failed: ${JSON.stringify(ticketBody)}`);
    }
    ids.tickets.push(ticketBody.conversation_id);

    // ---- pharmacy: pharmacist -> org -> pharmacy + PENDING refill chain ----
    const pharmacist = await seedUser(c, "pharmacist", "Maryam");
    const pharmacistId = (
      await c.query(
        `INSERT INTO user_profiles.pharmacists (user_id, first_name, last_name, license_number)
         VALUES ($1, $2, 'Ops112', $3) RETURNING pharmacist_id`,
        [pharmacist.user_id, pharmacist.firstName, `LIC-${RUN}-P`],
      )
    ).rows[0].pharmacist_id;
    ids.pharmacists.push(pharmacistId);
    const org = (
      await c.query(
        `INSERT INTO organization.organization (kind, name, status)
         VALUES ('pharmacy', $1, 'active') RETURNING org_id`,
        [`${RUN}-ph-org`],
      )
    ).rows[0].org_id;
    ids.orgs.push(org);
    await c.query(
      `INSERT INTO organization.organization_member (organization_id, user_id, role_in_org, status)
       VALUES ($1, $2, 'owner', 'active')`,
      [org, pharmacist.user_id],
    );
    const pharmacy = (
      await c.query(
        `INSERT INTO pharmacy.pharmacies (owner_pharmacist_id, organization_id, name, license_number, is_active)
         VALUES ($1, $2, $3, $4, true) RETURNING pharmacy_id`,
        [pharmacistId, org, `${RUN} دارخانه`, `LIC-${RUN}-PH`],
      )
    ).rows[0].pharmacy_id;
    ids.pharmacies.push(pharmacy);

    const refillPatient = await seedUser(c, "patient", "Ali");
    const refillPatientId = await seedPatientProfile(c, refillPatient);
    const medication = (
      await c.query(`INSERT INTO medication.medications (name) VALUES ($1) RETURNING medication_id`, [
        `${RUN} دارو`,
      ])
    ).rows[0].medication_id;
    ids.medications.push(medication);
    const patientMed = (
      await c.query(
        `INSERT INTO medication.patient_medications (patient_id, medication_id)
         VALUES ($1, $2) RETURNING patient_medication_id`,
        [refillPatientId, medication],
      )
    ).rows[0].patient_medication_id;
    ids.patientMeds.push(patientMed);
    const refill = (
      await c.query(
        `INSERT INTO pharmacy.refill_requests (patient_id, patient_medication_id, pharmacy_id, status)
         VALUES ($1, $2, $3, 'PENDING') RETURNING id`,
        [refillPatientId, patientMed, pharmacy],
      )
    ).rows[0].id;
    ids.refills.push(refill);

    // ---- doctor: profile + one connected patient + one deliberately unconnected ----
    const doctor = await seedUser(c, "doctor", "Niloofar");
    await c.query(
      `INSERT INTO user_profiles.doctors (user_id, first_name, last_name, license_number)
       VALUES ($1, $2, 'Ops112', $3)`,
      [doctor.user_id, doctor.firstName, `LIC-${RUN}-D`],
    );
    const docPatient = await seedUser(c, "patient", "Hassan");
    const docPatientId = await seedPatientProfile(c, docPatient);
    const foreignPatient = await seedUser(c, "patient", "Bahram");
    const foreignPatientId = await seedPatientProfile(c, foreignPatient);
    const connection = (
      await c.query(
        `INSERT INTO connections (requester_person_id, acceptor_account_id, acceptor_person_id, target_person_id, connection_type, permissions, status)
         VALUES ($1, $2, $2, $1, 'doctor', $3, 'active') RETURNING id`,
        [docPatientId, doctor.user_id, "view_profile,view_medications"],
      )
    ).rows[0].id;
    ids.connections.push(connection);

    // ---- admin & super_admin reviewer (canonical provider verification via real HTTP) ----
    const admin = await seedUser(c, "admin", "Omid");
    const superReviewer = await seedUser(c, "super_admin", "Reviewer");
    const { access_token: reviewerToken } = await apiJson("/auth/login", {
      method: "POST",
      body: { email: superReviewer.email, password: PASSWORD },
    });
    await apiJson("/admin/provider-reviews/policies", {
      method: "POST",
      token: reviewerToken,
      body: { approval_reference: `Playwright governance seed ${RUN}` },
    });
    await verifyProviderViaCanonicalHttp(c, {
      user: pharmacist,
      reviewerToken,
      firstName: pharmacist.firstName,
      lastName: "Ops112",
      licenseNumber: `LIC-${RUN}-P`,
    });
    await verifyProviderViaCanonicalHttp(c, {
      user: doctor,
      reviewerToken,
      firstName: doctor.firstName,
      lastName: "Ops112",
      licenseNumber: `LIC-${RUN}-D`,
    });

    fs.writeFileSync(
      ARTIFACT,
      JSON.stringify(
        {
          run: RUN,
          api: API,
          password: PASSWORD,
          agent,
          customer,
          pharmacist,
          doctor,
          admin,
          category,
          ticket: { id: ticketBody.conversation_id, subject: ticketSubject },
          refillId: refill,
          doctorPatient: { id: docPatientId, name: `${docPatient.firstName} Ops112` },
          foreignPatientId,
          ids,
        },
        null,
        2,
      ),
    );
    process.stderr.write(`[ops112] seeded run ${RUN}\n`);
  } finally {
    await c.end();
  }
}

module.exports = main;
module.exports.RUN = RUN;
module.exports.SUPPORT_ORG_ID = SUPPORT_ORG_ID;
module.exports.ARTIFACT = ARTIFACT;
module.exports.DB = DB;
