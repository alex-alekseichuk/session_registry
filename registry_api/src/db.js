const pgp = require('pg-promise')();

const config = require('./config');

// Shared pg-promise pool used by both API repositories.
const db = pgp(config.databaseUrl);

module.exports = db;
