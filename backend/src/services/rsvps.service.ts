import { pool } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { getMeetupOwnerAndStatus } from '../repositories/meetups.repo';
import { findRsvp, countGoing, upsertRsvp, deleteRsvp, listAttendees, getMyRsvpForMeetup, listMyRsvps } from '../repositories/rsvps.repo';

type RsvpStatus = 'GOING' | 'MAYBE' | 'DECLINED';

// Sets/updates a user's RSVP inside a single transaction. The meetup row and
// (when the new status is GOING) the meetup's existing GOING rsvp rows are
// locked with SELECT ... FOR UPDATE so two concurrent "Going" clicks near
// capacity can never both succeed and overshoot the capacity limit.
export async function setRsvp(meetupId: number, userId: number, status: RsvpStatus) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const meetup = await getMeetupOwnerAndStatus(meetupId, conn);
    if (!meetup) throw ApiError.notFound('This meetup no longer exists.');
    if (meetup.status === 'CANCELLED') {
      throw ApiError.unprocessable('This meetup has been cancelled.', 'MEETUP_CANCELLED');
    }

    const existing = await findRsvp(meetupId, userId, conn);

    if (status === 'GOING' && meetup.capacity > 0) {
      const alreadyGoing = existing?.status === 'GOING';
      const currentGoing = await countGoing(meetupId, conn);
      if (!alreadyGoing && currentGoing >= meetup.capacity) {
        throw ApiError.conflict('This meetup is at full capacity.', 'CAPACITY_FULL');
      }
    }

    await upsertRsvp(meetupId, userId, status, conn);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return getMyRsvpForMeetup(meetupId, userId);
}

export async function withdrawRsvp(meetupId: number, userId: number) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const meetup = await getMeetupOwnerAndStatus(meetupId, conn);
    if (!meetup) throw ApiError.notFound('This meetup no longer exists.');
    await deleteRsvp(meetupId, userId, conn);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function getAttendees(meetupId: number, status?: string) {
  return listAttendees(meetupId, status);
}

export async function getMyRsvps(userId: number) {
  return listMyRsvps(userId);
}
