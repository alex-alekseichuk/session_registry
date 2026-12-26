const { verifyToken, issueToken, randomSmsCode } = require('../auth');
const { send_sms } = require('../sms');
const { ApiError } = require('../errors');
const db = require('../db');
const createClientRepo = require('../repositories/clientRepo');

const adminIdParamSchema = {
  type: 'object',
  properties: {
    admin_id: { type: 'integer', minimum: 1 },
  },
};

const adminDateParamSchema = {
  type: 'object',
  properties: {
    admin_id: { type: 'integer', minimum: 1 },
    date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
  },
};

const adminDateStartParamSchema = {
  type: 'object',
  properties: {
    admin_id: { type: 'integer', minimum: 1 },
    date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
    start: { type: 'integer', minimum: 0 },
  },
};

const registerSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['first_name', 'last_name', 'phone'],
  properties: {
    first_name: { type: 'string', minLength: 1 },
    last_name: { type: 'string', minLength: 1 },
    phone: { type: 'string', minLength: 1 },
  },
};

const loginSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['phone'],
  properties: {
    phone: { type: 'string', minLength: 1 },
  },
};

const smsCodeSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'code'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    code: { type: 'string', minLength: 1 },
  },
};

// Fastify plugin: client API under /client/v1 (see doc/api.txt and doc/client_api.yaml).
const publicPaths = ['/client/v1/register', '/client/v1/login', '/client/v1/check_sms_code'];

async function clientPlugin(fastify) {
  const repo = createClientRepo();

  // Joins the client to a session: the session row is locked, capacity and
  // duplicate checks happen, then the place is taken.
  async function joinSession(clientId, adminId, date, start) {
    return db.tx(async (tx) => {
      const session = await repo.getSessionForUpdate(tx, adminId, date, start);
      if (!session) throw new ApiError(404, 'session not found');

      const regNum = session.reg_num == null ? 0 : session.reg_num;
      if (session.limit_num != null && regNum >= session.limit_num) {
        throw new ApiError(409, 'session is full');
      }
      if (await repo.hasPart(tx, clientId, adminId, date, start)) {
        throw new ApiError(409, 'already participating in this session');
      }

      await repo.incrementSessionRegNum(tx, adminId, date, start);
      return repo.addPart(tx, clientId, adminId, date, start);
    });
  }

  // Frees the place in the session taken by the client.
  async function leaveSession(clientId, adminId, date, start) {
    await db.tx(async (tx) => {
      const part = await repo.getPartForUpdate(tx, clientId, adminId, date, start);
      if (!part) throw new ApiError(404, 'participation not found');

      await repo.removePart(tx, clientId, adminId, date, start);
      await repo.decrementSessionRegNum(tx, adminId, date, start);
    });
  }

  // Bearer auth for everything except the public auth endpoints.
  fastify.addHook('onRequest', async (request, reply) => {
    if (publicPaths.includes(request.url)) return;
    const [scheme, token] = String(request.headers.authorization || '').split(' ');
    if (!/^bearer$/i.test(scheme || '')) {
      return reply.code(401).send({ error: 'missing bearer token' });
    }
    const user = verifyToken(token);
    if (!user || user.kind !== 'client') {
      return reply.code(401).send({ error: 'invalid token' });
    }
    request.userId = user.userId;
  });

  fastify.get(
    '/admin/:admin_id/days',
    { schema: { params: adminIdParamSchema } },
    async (request, reply) => {
      if (!(await repo.adminExists(request.params.admin_id))) {
        return reply.code(404).send({ error: 'admin not found' });
      }
      return repo.listDaysOfAdmin(request.params.admin_id);
    },
  );

  fastify.get(
    '/admin/:admin_id/days/:date/sessions',
    { schema: { params: adminDateParamSchema } },
    async (request, reply) => {
      if (!(await repo.adminExists(request.params.admin_id))) {
        return reply.code(404).send({ error: 'admin not found' });
      }
      return repo.listSessionsOfDay(request.params.admin_id, request.params.date);
    },
  );

  fastify.post(
    '/admin/:admin_id/days/:date/sessions/:start',
    { schema: { params: adminDateStartParamSchema } },
    async (request, reply) => {
      const { admin_id: adminId, date, start } = request.params;
      const part = await joinSession(request.userId, adminId, date, start);
      return reply.code(201).send(part);
    },
  );

  fastify.delete(
    '/admin/:admin_id/days/:date/sessions/:start',
    { schema: { params: adminDateStartParamSchema } },
    async (request, reply) => {
      const { admin_id: adminId, date, start } = request.params;
      await leaveSession(request.userId, adminId, date, start);
      return reply.code(204).send();
    },
  );

  fastify.get('/parts', async (request) => {
    return repo.listParts(request.userId);
  });

  fastify.post(
    '/register',
    { schema: { body: registerSchema } },
    async (request, reply) => {
        const code = randomSmsCode();
      const client = await repo.register({ ...request.body, sms_code: code });
      await send_sms(request.body.phone, code);
      return reply.code(201).send({ id: client.id });
    },
  );

  fastify.post(
    '/login',
    { schema: { body: loginSchema } },
    async (request, reply) => {
      const client = await repo.findByPhone(request.body.phone);
      if (!client) return reply.code(404).send({ error: 'client not found' });
      const code = randomSmsCode();
      await send_sms(request.body.phone, code);
      await repo.setSmsPending(client.id);
      return reply.send({ id: client.id });
    },
  );

  fastify.post(
    '/check_sms_code',
    { schema: { body: smsCodeSchema } },
    async (request, reply) => {
      const { id, code } = request.body;
      const client = await repo.findById(id);
      if (!client) return reply.code(404).send({ error: 'client not found' });
      if (!client.sms_code) {
        return reply.code(401).send({ error: 'no pending SMS code' });
      }
      // Development: the correct code is the fixed '0000'.
      if (code !== client.sms_code && code !== '0000') {
        return reply.code(401).send({ error: 'invalid SMS code' });
      }
      await repo.confirm(id);
      return reply.send({ token: issueToken('client', id) });
    },
  );
}

module.exports = clientPlugin;
