const Fastify = require('fastify');
const config = require('./config');
const adminPlugin = require('./api/admin');
const clientPlugin = require('./api/client');
const db = require('./db');

async function buildApp() {
  const app = Fastify({ logger: true });

  app.setErrorHandler((err, request, reply) => {
    // Errors carrying an HTTP status code (ApiError, fastify validation, ...).
    if (err.statusCode) {
      return reply.status(err.statusCode).send({ error: err.message });
    }
    // Common Postgres error codes.
    switch (err.code) {
      case '23505': // unique_violation
        return reply.status(409).send({ error: 'resource already exists' });
      case '23503': // foreign_key_violation
        return reply.status(404).send({ error: 'related resource not found' });
      case '22P02': // invalid_text_representation (e.g. bad date)
        return reply.status(400).send({ error: 'invalid value' });
      default:
        break;
    }
    request.log.error(err);
    return reply.status(500).send({ error: 'internal server error' });
  });

  // The two APIs are registered separately, each with its own prefix.
  app.register(adminPlugin, { prefix: '/admin/v1' });
  app.register(clientPlugin, { prefix: '/client/v1' });

  // Liveness/readiness probe: verifies the process and the database connection.
  app.get('/health', async () => {
    await db.query('SELECT 1');
    return { status: 'ok', db: 'ok' };
  });

  return app;
}

buildApp()
  .then((app) => app.listen({ port: config.port, host: '0.0.0.0' }))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
