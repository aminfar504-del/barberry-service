const { Pool } = require('pg');

// Supports either DATABASE_URL (Heroku / docker-compose) or the DB_* variables in DOCS.md
function createPool() {
  if (process.env.DATABASE_URL) {
    return new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    });
  }
  return new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'barberry_service',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  });
}

let client = null;

function getClient() {
  if (!client) client = createPool();
  return client;
}

module.exports = {
  // Any object with query(text, params) -> { rows } works (pg Pool, or PGlite in tests)
  query: (text, params) => getClient().query(text, params),
  setClient: (c) => {
    client = c;
  },
  close: async () => {
    if (client && typeof client.end === 'function') await client.end();
    client = null;
  },
};
