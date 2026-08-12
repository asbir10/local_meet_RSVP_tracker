import dotenv from 'dotenv';
dotenv.config();

function required(name: string, fallback?: string): string {
  const val = process.env[name] ?? fallback;
  if (val === undefined) throw new Error(`Missing required env var: ${name}`);
  return val;
}

export const env = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: 'localmeet_token',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  db: {
    host: required('DB_HOST', 'mysql'),
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: required('DB_USER', 'localmeet'),
    password: required('DB_PASSWORD', 'localmeet'),
    database: required('DB_NAME', 'localmeet'),
  },
};
