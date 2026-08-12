// Polls MySQL until it accepts connections. A container being "started" is
// not the same as MySQL being ready to accept connections, so relying on
// docker-compose `depends_on` alone causes cold-boot races — this closes
// that gap before migrations run.
const mysql = require('mysql2/promise');

const host = process.env.DB_HOST || 'mysql';
const port = parseInt(process.env.DB_PORT || '3306', 10);
const user = process.env.DB_USER || 'localmeet';
const password = process.env.DB_PASSWORD || 'localmeet';
const database = process.env.DB_NAME || 'localmeet';

const MAX_ATTEMPTS = 30;
const DELAY_MS = 2000;

async function waitForDb() {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const conn = await mysql.createConnection({ host, port, user, password, database });
      await conn.ping();
      await conn.end();
      console.log('Database is ready.');
      return;
    } catch (err) {
      console.log(`Waiting for database... (attempt ${attempt}/${MAX_ATTEMPTS})`);
      await new Promise((r) => setTimeout(r, DELAY_MS));
    }
  }
  throw new Error('Database did not become ready in time.');
}

waitForDb().catch((err) => {
  console.error(err);
  process.exit(1);
});
