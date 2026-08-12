// Applies any .sql files in /app/database/migrations that aren't yet recorded
// in the _migrations tracking table, in filename order. Idempotent: running
// this again on an already-migrated database is a no-op. Runs automatically
// as part of the backend container's entrypoint (see backend/Dockerfile).
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'database', 'migrations');

const dbConfig = {
  host: process.env.DB_HOST || 'mysql',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'localmeet',
  password: process.env.DB_PASSWORD || 'localmeet',
  database: process.env.DB_NAME || 'localmeet',
  multipleStatements: true,
};

async function run() {
  const conn = await mysql.createConnection(dbConfig);

  // Bootstrap the tracking table itself first (idempotent CREATE TABLE IF NOT EXISTS).
  await conn.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      filename VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql') && f !== '000_migrations_meta.sql')
    .sort();

  const [appliedRows] = await conn.query('SELECT filename FROM _migrations');
  const applied = new Set(appliedRows.map((r) => r.filename));

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`Skipping already-applied migration: ${file}`);
      continue;
    }
    console.log(`Applying migration: ${file}`);
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    await conn.query(sql);
    await conn.query('INSERT INTO _migrations (filename) VALUES (?)', [file]);
  }

  await conn.end();
  console.log('Migrations complete.');
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
