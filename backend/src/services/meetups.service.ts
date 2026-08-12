import { pool } from '../config/db';
import { ApiError } from '../utils/ApiError';
import * as repo from '../repositories/meetups.repo';
import { RowDataPacket } from 'mysql2';

export interface ListParams {
  search?: string;
  categoryId?: number;
  upcomingOnly?: boolean;
  page: number;
  limit: number;
}

export async function listMeetups(params: ListParams) {
  const { data, total } = await repo.listMeetups(params);
  return {
    data,
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
      hasNextPage: params.page * params.limit < total,
      hasPreviousPage: params.page > 1,
    },
  };
}

export async function getMeetup(id: number) {
  const meetup = await repo.getMeetupById(id);
  if (!meetup) throw ApiError.notFound('This meetup no longer exists.');
  return meetup;
}

export async function listMyMeetups(userId: number) {
  return repo.listMeetupsByCreator(userId);
}

export interface CreateInput {
  title: string;
  description: string;
  categoryId: number | null;
  eventDate: string;
  startTime: string;
  endTime: string;
  locationName: string;
  address: string;
  capacity: number;
}

export async function createMeetup(userId: number, input: CreateInput) {
  const id = await repo.createMeetup({ ...input, createdBy: userId });
  return getMeetup(id);
}

// The single source of truth for the "only the owner may edit/delete" rule.
// Called by every mutating controller before touching the row. Never trusts
// a created_by value from the request body — always re-derives ownership
// from the database against the authenticated user id from the verified JWT.
async function assertOwnership(meetupId: number, userId: number) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT created_by FROM meetups WHERE id = :id', { id: meetupId });
  const meetup = rows[0];
  if (!meetup) throw ApiError.notFound('This meetup no longer exists.');
  if (meetup.created_by !== userId) {
    throw ApiError.forbidden('You do not own this meetup.');
  }
}

export async function updateMeetup(meetupId: number, userId: number, input: Partial<CreateInput>) {
  await assertOwnership(meetupId, userId);
  await repo.updateMeetup(meetupId, input);
  return getMeetup(meetupId);
}

// Prefers soft-cancellation over hard delete once a meetup has RSVP history,
// so attendee records and audit history are preserved. Hard-deletes only
// when there is no RSVP activity yet.
export async function cancelOrDeleteMeetup(meetupId: number, userId: number) {
  await assertOwnership(meetupId, userId);

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM rsvps WHERE meetup_id = :id',
    { id: meetupId }
  );
  const hasRsvps = (rows[0].cnt as number) > 0;

  if (hasRsvps) {
    await repo.cancelMeetup(meetupId);
    return { softCancelled: true };
  }
  await repo.hardDeleteMeetup(meetupId);
  return { softCancelled: false };
}
