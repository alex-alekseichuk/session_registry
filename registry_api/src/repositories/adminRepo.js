const db = require('../db');

// ids are auto-incremented by Postgres (identity columns in the schema).
function createAdminRepo() {
  return {
    // --- accounts -------------------------------------------------------
    // One admin per phone: a new record is inserted, or the existing record
    // with the same phone is updated (fresh sms_code) and its id returned.
    async register({ first_name, last_name, phone, org_name, sms_code }) {
      return db.one(
        `INSERT INTO registry.admins
           (first_name, last_name, phone, org_name, status, sms_code, created_at)
         VALUES ($1, $2, $3, $4, 'new', $5, now())
         ON CONFLICT (phone) DO UPDATE SET sms_code = EXCLUDED.sms_code
         RETURNING id`,
        [first_name, last_name, phone, org_name, sms_code],
      );
    },

    async findById(id) {
      return db.oneOrNone(
        `SELECT id, status, sms_code FROM registry.admins WHERE id = $1`,
        [id],
      );
    },

    async findByPhone(phone) {
      return db.oneOrNone(
        `SELECT id, status, sms_code FROM registry.admins WHERE phone = $1`,
        [phone],
      );
    },

    // Store the (random) SMS code issued to the admin; in production it is
    // also sent to the phone via an SMS provider.
    async issueSmsCode(id, code) {
      await db.none(`UPDATE registry.admins SET sms_code = $1 WHERE id = $2`, [code, id]);
    },

    // The SMS code was verified: the admin is confirmed and the single-use
    // code is removed from the record.
    async confirm(id) {
      return db.one(
        `UPDATE registry.admins
           SET status = 'confirmed', sms_code = NULL
         WHERE id = $1
         RETURNING id`,
        [id],
      );
    },

    // --- days ------------------------------------------------------------
    async dayExists(adminId, date) {
      return !!(await db.oneOrNone(
        `SELECT 1 FROM registry.days WHERE admin_id = $1 AND date = $2`,
        [adminId, date],
      ));
    },

    async listDays(adminId) {
      return db.any(
        `SELECT date
           FROM registry.days
          WHERE admin_id = $1
          ORDER BY date`,
        [adminId],
      );
    },

    // Adds the day to the admin's schedule; if the day already exists the
    // existing row is returned (idempotent).
    async addDay(adminId, date) {
      return db.one(
        `INSERT INTO registry.days (admin_id, date)
         VALUES ($1, $2)
         ON CONFLICT (admin_id, date) DO UPDATE SET date = EXCLUDED.date
         RETURNING date`,
        [adminId, date],
      );
    },

    // --- sessions --------------------------------------------------------
    async listSessions(adminId, date) {
      return db.any(
        `SELECT start, limit_num, reg_num
           FROM registry.sessions
          WHERE admin_id = $1 AND date = $2
          ORDER BY start`,
        [adminId, date],
      );
    },

    async addSession(adminId, date, start, limitNum) {
      return db.one(
        `INSERT INTO registry.sessions (admin_id, date, start, limit_num)
         VALUES ($1, $2, $3, $4)
         RETURNING start, limit_num`,
        [adminId, date, start, limitNum],
      );
    },
  };
}

module.exports = createAdminRepo;
