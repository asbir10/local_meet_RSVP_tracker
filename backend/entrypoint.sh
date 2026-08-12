#!/bin/sh
set -e

echo "Waiting for database..."
node migrate/wait-for-db.js

echo "Running migrations..."
node migrate/migrate.js

echo "Seeding database..."
node migrate/seed.js

echo "Starting API server..."
exec node dist/server.js
