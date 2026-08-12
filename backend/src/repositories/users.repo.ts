import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'USER' | 'ADMIN';
  is_active: number;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = :email LIMIT 1',
    { email }
  );
  return rows[0] ?? null;
}

export async function findUserById(id: number): Promise<Omit<UserRow, 'password_hash'> | null> {
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, role, is_active FROM users WHERE id = :id LIMIT 1',
    { id }
  );
  return rows[0] ?? null;
}
