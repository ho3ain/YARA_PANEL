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

    // ---- doctor: one connected patient + one deliberately unconnected ----
    const doctor = await seedUser(c, "doctor", "Niloofar");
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

    // ---- admin (role registry permissions; no membership needed) ----
    const admin = await seedUser(c, "admin", "Omid");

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
