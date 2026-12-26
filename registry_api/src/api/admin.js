const { verifyToken, issueToken, randomSmsCode } = require('../auth');
const { send_sms } = require('../sms');
const { ApiError } = require('../errors');
const createAdminRepo = require('../repositories/adminRepo');

const dateParamSchema = {
  type: 'object',
  properties: {
    date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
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
    org_name: { type: 'string', minLength: 1 },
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

const daySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['date'],
  properties: {
    date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
  },
};

const sessionSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['start'],
  properties: {
    start: { type: 'integer', minimum: 0 },
    limit_num: { type: 'integer', minimum: 1 },
  },
};

// Fastify plugin: admin API under /admin/v1 (see doc/api.txt and doc/admin_api.yaml).
const publicPaths = ['/admin/v1/register', '/admin/v1/login', '/admin/v1/check_sms_code'];

async function adminPlugin(fastify) {
  const repo = createAdminRepo();

  // Bearer auth for everything except the public auth endpoints.
  fastify.addHook('onRequest', async (request, reply) => {
    if (publicPaths.includes(request.url)) return;
    const [scheme, token] = String(request.headers.authorization || '').split(' ');
    if (!/^bearer$/i.test(scheme || '')) {
      return reply.code(401).send({ error: 'missing bearer token' });
    }
    const user = verifyToken(token);
    if (!user || user.kind !== 'admin') {
      return reply.code(401).send({ error: 'invalid token' });
    }
    request.userId = user.userId;
  });

  fastify.post(
    '/register',
    { schema: { body: registerSchema } },
    async (request, reply) => {
      const code = randomSmsCode();
      const admin = await repo.register({ ...request.body, sms_code: code });
      await send_sms(request.body.phone, code);
      return reply.code(201).send({ id: admin.id });
    },
  );

  fastify.post(
    '/login',
    { schema: { body: loginSchema } },
    async (request, reply) => {
      const admin = await repo.findByPhone(request.body.phone);
      if (!admin) return reply.code(404).send({ error: 'admin not found' });
      const code = randomSmsCode();
      await send_sms(request.body.phone, code);
      await repo.issueSmsCode(admin.id, code);
      return reply.send({ id: admin.id });
    },
  );

  fastify.post(
    '/check_sms_code',
    { schema: { body: smsCodeSchema } },
    async (request, reply) => {
      const { id, code } = request.body;
      const admin = await repo.findById(id);
      if (!admin) return reply.code(404).send({ error: 'admin not found' });
      if (!admin.sms_code) {
        return reply.code(401).send({ error: 'no pending SMS code' });
      }
      // Development: the correct code is the fixed '0000'.
      if (code !== admin.sms_code && code !== '0000') {
        return reply.code(401).send({ error: 'invalid SMS code' });
      }
      await repo.confirm(id);
      return reply.send({ token: issueToken('admin', id) });
    },
  );

  fastify.get('/days', async (request) => {
    return repo.listDays(request.userId);
  });

  // ISO dates compare lexicographically, so this is a plain string check.
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`;
  };

  // Days can only be created for today or the future.
  fastify.post(
    '/days',
    { schema: { body: daySchema } },
    async (request, reply) => {
      if (request.body.date < today()) {
        return reply.code(400).send({ error: 'cannot create a day in the past' });
      }
      const day = await repo.addDay(request.userId, request.body.date);
      return reply.code(201).send(day);
    },
  );

  fastify.get(
    '/days/:date/sessions',
    { schema: { params: dateParamSchema } },
    async (request) => {
      return repo.listSessions(request.userId, request.params.date);
    },
  );

  fastify.post(
    '/days/:date/sessions',
    { schema: { params: dateParamSchema, body: sessionSchema } },
    async (request, reply) => {
      const { start, limit_num } = request.body;
      const { date } = request.params;
      if (!(await repo.dayExists(request.userId, date))) {
        return reply.code(404).send({ error: 'day not found' });
      }
      try {
        return await repo.addSession(request.userId, date, start, limit_num ?? 1);
      } catch (err) {
        if (err.code === '23505') {
          throw new ApiError(409, 'session already exists');
        }
        throw err;
      }
    },
  );
}

module.exports = adminPlugin;
