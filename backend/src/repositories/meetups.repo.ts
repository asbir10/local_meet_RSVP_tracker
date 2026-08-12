import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader, PoolConnection } from 'mysql2/promise';

export interface MeetupRow extends RowDataPacket {
  id: number;
  title: string;
  description: string;
  category_id: number | null;
  category_name: string | null;
  created_by: number;
  creator_name: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location_name: string;
  address: string;
  capacity: number;
  status: 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';
  going_count: number;
  maybe_count: number;
  declined_count: number;
  created_at: string;
  updated_at: string;
}

export interface ListFilters {
  search?: string;
  categoryId?: number;
  upcomingOnly?: boolean;
  page: number;
  limit: number;
}

const BASE_SELECT = `
  SELECT
    m.id, m.title, m.description, m.category_id, c.name AS category_name,
    m.created_by, u.name AS creator_name,
    m.event_date, m.start_time, m.end_time, m.location_name, m.address,
    m.capacity, m.status, m.created_at, m.updated_at,
    COALESCE(SUM(r.status = 'GOING'), 0) AS going_count,
    COALESCE(SUM(r.status = 'MAYBE'), 0) AS maybe_count,
    COALESCE(SUM(r.status = 'DECLINED'), 0) AS declined_count
  FROM meetups m
  JOIN users u ON u.id = m.created_by
  LEFT JOIN categories c ON c.id = m.category_id
  LEFT JOIN rsvps r ON r.meetup_id = m.id
`;

export async function listMeetups(filters: ListFilters): Promise<{ data: MeetupRow[]; total: number }> {
  const where: string[] = [];
  const params: Record<string, any> = {};

  if (filters.search) {
    where.push('(m.title LIKE :search OR m.description LIKE :search OR m.location_name LIKE :search)');
    params.search = `%${filters.search}%`;
  }
  if (filters.categoryId) {
    where.push('m.category_id = :categoryId');
    params.categoryId = filters.categoryId;
  }
  if (filters.upcomingOnly) {
    where.push('m.event_date >= CURDATE()');
  }
  where.push("m.status != 'CANCELLED'");

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const offset = (filters.page - 1) * filters.limit;

  const [rows] = await pool.query<MeetupRow[]>(
    `${BASE_SELECT} ${whereClause} GROUP BY m.id ORDER BY m.event_date ASC, m.start_time ASC LIMIT :limit OFFSET :offset`,
    { ...params, limit: filters.limit, offset }
  );

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM meetups m ${whereClause}`,
    params
  );

  return { data: rows, total: countRows[0].total as number };
}

export async function getMeetupById(id: number, conn: PoolConnection | typeof pool = pool): Promise<MeetupRow | null> {
  const [rows] = await conn.query<MeetupRow[]>(
    `${BASE_SELECT} WHERE m.id = :id GROUP BY m.id`,
    { id }
  );
  return rows[0] ?? null;
}

export async function listMeetupsByCreator(userId: number): Promise<MeetupRow[]> {
  const [rows] = await pool.query<MeetupRow[]>(
    `${BASE_SELECT} WHERE m.created_by = :userId GROUP BY m.id ORDER BY m.event_date DESC`,
    { userId }
  );
  return rows;
}

export interface CreateMeetupInput {
  title: string;
  description: string;
  categoryId: number | null;
  createdBy: number;
  eventDate: string;
  startTime: string;
  endTime: string;
  locationName: string;
  address: string;
  capacity: number;
}

export async function createMeetup(input: CreateMeetupInput): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO meetups
      (title, description, category_id, created_by, event_date, start_time, end_time, location_name, address, capacity)
     VALUES (:title, :description, :categoryId, :createdBy, :eventDate, :startTime, :endTime, :locationName, :address, :capacity)`,
    { ...input } as Record<string, any>
  );
  return result.insertId;
}

export interface UpdateMeetupInput {
  title?: string;
  description?: string;
  categoryId?: number | null;
  eventDate?: string;
  startTime?: string;
  endTime?: string;
  locationName?: string;
  address?: string;
  capacity?: number;
}

export async function updateMeetup(id: number, input: UpdateMeetupInput): Promise<void> {
  const fields = Object.entries(input).filter(([, v]) => v !== undefined);
  if (fields.length === 0) return;

  const columnMap: Record<string, string> = {
    title: 'title', description: 'description', categoryId: 'category_id',
    eventDate: 'event_date', startTime: 'start_time', endTime: 'end_time',
    locationName: 'location_name', address: 'address', capacity: 'capacity',
  };

  const setClause = fields.map(([k]) => `${columnMap[k]} = :${k}`).join(', ');
  const params = Object.fromEntries(fields);
  await pool.query(`UPDATE meetups SET ${setClause} WHERE id = :id`, { ...params, id });
}

export async function cancelMeetup(id: number): Promise<void> {
  await pool.query("UPDATE meetups SET status = 'CANCELLED' WHERE id = :id", { id });
}

export async function hardDeleteMeetup(id: number): Promise<void> {
  await pool.query('DELETE FROM meetups WHERE id = :id', { id });
}

// Used by the RSVP service to determine ownership before any mutation.
export async function getMeetupOwnerAndStatus(
  id: number,
  conn: PoolConnection
): Promise<{ created_by: number; status: string; capacity: number } | null> {
  const [rows] = await conn.query<RowDataPacket[]>(
    'SELECT created_by, status, capacity FROM meetups WHERE id = :id FOR UPDATE',
    { id }
  );
  return (rows[0] as any) ?? null;
}
