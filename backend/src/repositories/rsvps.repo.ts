import { pool } from '../config/db';
import { RowDataPacket, PoolConnection } from 'mysql2/promise';

export interface RsvpRow extends RowDataPacket {
  id: number;
  meetup_id: number;
  user_id: number;
  status: 'GOING' | 'MAYBE' | 'DECLINED';
}

export async function findRsvp(meetupId: number, userId: number, conn: PoolConnection): Promise<RsvpRow | null> {
  const [rows] = await conn.query<RsvpRow[]>(
    'SELECT id, meetup_id, user_id, status FROM rsvps WHERE meetup_id = :meetupId AND user_id = :userId FOR UPDATE',
    { meetupId, userId }
  );
  return rows[0] ?? null;
}

// Counts confirmed (GOING) seats for a meetup. Row-locks the rsvps rows for
// this meetup so concurrent RSVP writes serialize against capacity checks.
export async function countGoing(meetupId: number, conn: PoolConnection): Promise<number> {
  const [rows] = await conn.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM rsvps WHERE meetup_id = :meetupId AND status = 'GOING' FOR UPDATE",
    { meetupId }
  );
  return rows[0].cnt as number;
}

export async function upsertRsvp(
  meetupId: number,
  userId: number,
  status: 'GOING' | 'MAYBE' | 'DECLINED',
  conn: PoolConnection
): Promise<void> {
  await conn.query(
    `INSERT INTO rsvps (meetup_id, user_id, status) VALUES (:meetupId, :userId, :status)
     ON DUPLICATE KEY UPDATE status = VALUES(status)`,
    { meetupId, userId, status }
  );
}

export async function deleteRsvp(meetupId: number, userId: number, conn: PoolConnection): Promise<void> {
  await conn.query('DELETE FROM rsvps WHERE meetup_id = :meetupId AND user_id = :userId', { meetupId, userId });
}

export interface AttendeeRow extends RowDataPacket {
  id: number;
  name: string;
  status: 'GOING' | 'MAYBE' | 'DECLINED';
}

export async function listAttendees(meetupId: number, status?: string): Promise<AttendeeRow[]> {
  const params: Record<string, any> = { meetupId };
  let statusClause = '';
  if (status) {
    statusClause = 'AND r.status = :status';
    params.status = status;
  }
  const [rows] = await pool.query<AttendeeRow[]>(
    `SELECT u.id, u.name, r.status
     FROM rsvps r JOIN users u ON u.id = r.user_id
     WHERE r.meetup_id = :meetupId ${statusClause}
     ORDER BY r.updated_at DESC`,
    params
  );
  return rows;
}

export async function getMyRsvpForMeetup(meetupId: number, userId: number): Promise<RsvpRow | null> {
  const [rows] = await pool.query<RsvpRow[]>(
    'SELECT id, meetup_id, user_id, status FROM rsvps WHERE meetup_id = :meetupId AND user_id = :userId LIMIT 1',
    { meetupId, userId }
  );
  return rows[0] ?? null;
}

export async function listMyRsvps(userId: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT r.status, m.id AS meetup_id, m.title, m.event_date, m.start_time, m.status AS meetup_status
     FROM rsvps r JOIN meetups m ON m.id = r.meetup_id
     WHERE r.user_id = :userId
     ORDER BY m.event_date ASC`,
    { userId }
  );
  return rows;
}
