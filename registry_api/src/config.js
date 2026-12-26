const config = {
  port: Number(process.env.PORT) || 8000,
  // Same DSN as the db / db-migrate compose services (see .env).
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://registry:registry@db:5432/registry?sslmode=disable',
  // Secret used to sign bearer tokens and derive SMS codes.
  tokenSecret: process.env.TOKEN_SECRET || 'registry-api-dev-secret',
};

module.exports = config;
