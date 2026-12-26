const db = require('../db');

// ids are auto-incremented by Postgres (serial columns in the schema).
function createClientRepo() {
  return {
    // --- accounts -------------------------------------------------------
    async register({ first_name, last_name, phone }) {
      return db.one(
        `INSERT INTO registry.clients
           (first_name, last_name, phone, status, sms_code, created_at)
         VALUES ($1, $2, $3, 'new', 'new', now())
         RETURNING id`,
        [first_name, last_name, phone],
      );
    },

    async findById(id) {
      return db.oneOrNone(
        `SELECT id, status, sms_code FROM registry.clients WHERE id = $1`,
        [id],
      );
    },

    async findByPhone(phone) {
      return db.oneOrNone(
        `SELECT id, status, sms_code FROM registry.clients WHERE phone = $1`,
        [phone],
      );
    },

    // Mark the client as having a pending (sent) SMS code.
    async setSmsPending(id) {
      await db.none(`UPDATE registry.clients SET sms_code = 'new' WHERE id = $1`, [id]);
    },

    // The SMS code was verified: the client is confirmed.
    async confirm(id) {
      return db.one(
        `UPDATE registry.clients
           SET status = 'confirmed', sms_code = 'confirmed'
         WHERE id = $1
         RETURNING id`,
        [id],
      );
    },

    // --- schedules of an admin -------------------------------------------
    async adminExists(adminId) {
      return !!(await db.oneOrNone(
        `SELECT 1 AS ok FROM registry.admins WHERE id = $1`,
        [adminId],
      ));
    },

    async listDaysOfAdmin(adminId) {
      return db.any(
        `SELECT admin_id, date
           FROM registry.days
          WHERE admin_id = $1
          ORDER BY date`,
        [adminId],
      );
    },

    async listSessionsOfDay(adminId, date) {
      return db.any(
        `SELECT admin_id, date, start, limit_num, reg_num
           FROM registry.sessions
          WHERE admin_id = $1 AND date = $2
          ORDER BY start`,
        [adminId, date],
      );
    },

    // --- participation ----------------------------------------------------
    // Elementary operations on session places (one statement each);
    // composed inside a transaction by the client plugin. `q` is the
    // transaction they are executed through.
    async getSessionForUpdate(q, adminId, date, start) {
      return q.oneOrNone(
        `SELECT limit_num, reg_num
           FROM registry.sessions
          WHERE admin_id = $1 AND date = $2 AND start = $3
          FOR UPDATE`,
        [adminId, date, start],
      );
    },

    async hasPart(q, clientId, adminId, date, start) {
      return !!(await q.oneOrNone(
        `SELECT 1
           FROM registry.parts
          WHERE client_id = $1 AND admin_id = $2 AND date = $3 AND start = $4`,
        [clientId, adminId, date, start],
      ));
    },

    async incrementSessionRegNum(q, adminId, date, start) {
      await q.none(
        `UPDATE registry.sessions SET reg_num = COALESCE(reg_num, 0) + 1
          WHERE admin_id = $1 AND date = $2 AND start = $3`,
        [adminId, date, start],
      );
    },

    async addPart(q, clientId, adminId, date, start) {
      return q.one(
        `INSERT INTO registry.parts (client_id, admin_id, date, start)
           VALUES ($1, $2, $3, $4)
           RETURNING client_id, admin_id, date, start`,
        [clientId, adminId, date, start],
      );
    },

    async getPartForUpdate(q, clientId, adminId, date, start) {
      return q.oneOrNone(
        `SELECT 1
           FROM registry.parts
          WHERE client_id = $1 AND admin_id = $2 AND date = $3 AND start = $4
          FOR UPDATE`,
        [clientId, adminId, date, start],
      );
    },

    async removePart(q, clientId, adminId, date, start) {
      await q.none(
        `DELETE FROM registry.parts
           WHERE client_id = $1 AND admin_id = $2 AND date = $3 AND start = $4`,
        [clientId, adminId, date, start],
      );
    },

    async decrementSessionRegNum(q, adminId, date, start) {
      await q.none(
        `UPDATE registry.sessions SET reg_num = reg_num - 1
          WHERE admin_id = $1 AND date = $2 AND start = $3`,
        [adminId, date, start],
      );
    },

        async listParts(clientId) {
      // The parts page shows the admin's name, so join the admins table.
      return db.any(
        `SELECT p.client_id, p.admin_id, p.date, p.start,
                a.first_name, a.last_name
           FROM registry.parts p
           JOIN registry.admins a ON a.id = p.admin_id
          WHERE p.client_id = $1
            ORDER BY p.date, p.start`,
        [clientId],
      );
    },
  };
}

module.exports = createClientRepo;
