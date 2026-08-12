import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
}

export async function listCategories(): Promise<CategoryRow[]> {
  const [rows] = await pool.query<CategoryRow[]>('SELECT id, name FROM categories ORDER BY name ASC');
  return rows;
}
