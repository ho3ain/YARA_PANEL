/**
 * OPS-112 global teardown — marker-scoped cleanup of exactly the rows the
 * global setup created (FK-safe order, pinned support org untouched).
 */
const fs = require("node:fs");
const { Client } = require("pg");
const setup = require("./global-setup.js");
const { ARTIFACT, DB } = setup;

module.exports = async function globalTeardown() {
  if (!fs.existsSync(ARTIFACT)) return;
  const state = JSON.parse(fs.readFileSync(ARTIFACT, "utf8"));
  const ids = state.ids;
  const c = new Client(DB);
  await c.connect();
  try {
    const one = (arr) => [arr];
    for (const [stmt, target] of [
      [`DELETE FROM communication.support_ticket_events WHERE ticket_id = ANY($1)`, ids.tickets],
      [`DELETE FROM communication.chat_messages WHERE conversation_id = ANY($1)`, ids.tickets],
      [`DELETE FROM communication.conversation_participants WHERE conversation_id = ANY($1)`, ids.tickets],
      [`DELETE FROM communication.chat_conversations WHERE conversation_id = ANY($1)`, ids.tickets],
      [`DELETE FROM audit.medical_audit_log WHERE entity_id = ANY($1)`, ids.tickets],
      [`DELETE FROM pharmacy.refill_requests WHERE id = ANY($1)`, ids.refills],
      [`DELETE FROM medication.patient_medications WHERE patient_medication_id = ANY($1)`, ids.patientMeds],
      [`DELETE FROM medication.medications WHERE medication_id = ANY($1)`, ids.medications],
      [`DELETE FROM connections WHERE id = ANY($1)`, ids.connections],
      [`DELETE FROM user_profiles.patients WHERE patient_id = ANY($1)`, ids.patients],
      [`DELETE FROM pharmacy.pharmacies WHERE pharmacy_id = ANY($1)`, ids.pharmacies],
      [`DELETE FROM user_profiles.pharmacists WHERE pharmacist_id = ANY($1)`, ids.pharmacists],
      [
        `DELETE FROM organization.organization_member WHERE organization_id = ANY($1) AND organization_id <> 'b3a1d0c5-4e2f-4a97-8b6d-1c0f2e3a4b5c'`,
        ids.orgs,
      ],
      [`DELETE FROM organization.organization WHERE org_id = ANY($1) AND org_id <> 'b3a1d0c5-4e2f-4a97-8b6d-1c0f2e3a4b5c'`, ids.orgs],
      [`DELETE FROM communication.support_categories WHERE id = ANY($1)`, ids.categories],
    ].map(([stmt, target]) => [stmt, one(target)])) {
      await c.query(stmt, target);
    }
    // auth.users is self-referencing (users.invited_by) — cut that first
    await c.query(`UPDATE auth.users SET invited_by = NULL WHERE invited_by = ANY($1)`, [ids.users]);
    await c.query(`DELETE FROM organization.organization_member WHERE user_id = ANY($1)`, [ids.users]);
    await c.query(`DELETE FROM notification.notifications WHERE user_id = ANY($1)`, [ids.users]);
    await c.query(`DELETE FROM auth.users WHERE user_id = ANY($1)`, [ids.users]);
    fs.unlinkSync(ARTIFACT);
    process.stderr.write(`[ops112] cleaned run ${state.run}\n`);
  } finally {
    await c.end();
  }
};
