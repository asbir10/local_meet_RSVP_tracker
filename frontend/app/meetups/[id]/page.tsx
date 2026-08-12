'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, ApiRequestError } from '@/lib/api';
import { useAuth } from '@/lib/AuthContext';
import { Meetup, Attendee } from '@/lib/types';
import { StatusBadge } from '@/components/StatusBadge';
import { ErrorBanner } from '@/components/ErrorBanner';

export default function MeetupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const id = params?.id as string;

  const [meetup, setMeetup] = useState<Meetup | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [myStatus, setMyStatus] = useState<'GOING' | 'MAYBE' | 'DECLINED' | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const m = await apiFetch<Meetup>(`/meetups/${id}`);
      setMeetup(m);
      const a = await apiFetch<Attendee[]>(`/meetups/${id}/rsvps`);
      setAttendees(a);
      if (user) {
        const mine = await apiFetch<{ meetup_id: number; status: 'GOING' | 'MAYBE' | 'DECLINED' }[]>('/users/me/rsvps');
        const match = mine.find((r) => String(r.meetup_id) === String(id));
        setMyStatus(match ? match.status : null);
      } else {
        setMyStatus(null);
      }
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to load this meetup.');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => { load(); }, [load]);

  async function handleRsvp(status: 'GOING' | 'MAYBE' | 'DECLINED') {
    setActionError(null);
    setRsvpBusy(true);
    try {
      await apiFetch(`/meetups/${id}/rsvp`, { method: 'POST', body: JSON.stringify({ status }) });
      await load();
    } catch (err) {
      setActionError(err instanceof ApiRequestError ? err.message : 'Unable to RSVP right now.');
    } finally {
      setRsvpBusy(false);
    }
  }

  async function handleDelete() {
    setDeleteBusy(true);
    setActionError(null);
    try {
      await apiFetch(`/meetups/${id}`, { method: 'DELETE' });
      router.push('/my-meetups');
    } catch (err) {
      setActionError(err instanceof ApiRequestError ? err.message : 'Unable to delete this meetup.');
      setDeleteBusy(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (error || !meetup) return <ErrorBanner message={error || 'Meetup not found.'} />;

  const isOwner = user && user.id === meetup.created_by;
  const isFull = meetup.capacity > 0 && meetup.going_count >= meetup.capacity && myStatus !== 'GOING';
  const isCancelled = meetup.status === 'CANCELLED';

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/meetups" className="mb-4 inline-block text-sm text-brand-600 hover:underline">← Back to meetups</Link>

      {isCancelled && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          This meetup has been cancelled.
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          {meetup.category_name && (
            <span className="inline-block rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
              {meetup.category_name}
            </span>
          )}
          {isOwner && (
            <div className="flex gap-2 text-xs">
              <Link href={`/meetups/${id}/edit`} className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-50">Edit</Link>
              {!confirmingDelete ? (
                <button onClick={() => setConfirmingDelete(true)} className="rounded border border-red-300 px-2 py-1 text-red-600 hover:bg-red-50">
                  Delete
                </button>
              ) : (
                <span className="flex items-center gap-1">
                  Are you sure?
                  <button disabled={deleteBusy} onClick={handleDelete} className="rounded bg-red-600 px-2 py-1 text-white">
                    {deleteBusy ? 'Deleting…' : 'Yes'}
                  </button>
                  <button onClick={() => setConfirmingDelete(false)} className="rounded border border-slate-300 px-2 py-1">No</button>
                </span>
              )}
            </div>
          )}
        </div>

        <h1 className="mb-2 text-2xl font-semibold text-ink">{meetup.title}</h1>
        <p className="mb-4 text-sm text-slate-500">
          {new Date(meetup.event_date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          {' · '}{meetup.start_time.slice(0, 5)} – {meetup.end_time.slice(0, 5)}
        </p>
        <p className="mb-4 text-sm text-slate-600">{meetup.location_name} — {meetup.address}</p>
        <p className="mb-6 whitespace-pre-wrap text-slate-700">{meetup.description}</p>
        <p className="mb-6 text-sm text-slate-500">Hosted by {meetup.creator_name}</p>

        <div className="mb-6 flex gap-6 text-sm">
          <span><strong className="text-ink">{meetup.going_count}</strong> Going</span>
          <span><strong className="text-ink">{meetup.maybe_count}</strong> Maybe</span>
          <span><strong className="text-ink">{meetup.declined_count}</strong> Declined</span>
          {meetup.capacity > 0 && <span className="text-slate-400">Capacity: {meetup.going_count}/{meetup.capacity}</span>}
        </div>

        <ErrorBanner message={actionError} />

        {!user ? (
          <p className="text-sm text-slate-500">
            <Link href="/login" className="text-brand-600 hover:underline">Log in</Link> to RSVP to this meetup.
          </p>
        ) : isCancelled ? null : (
          <div className="flex flex-wrap gap-2">
            {(['GOING', 'MAYBE', 'DECLINED'] as const).map((status) => (
              <button
                key={status}
                disabled={rsvpBusy || (status === 'GOING' && isFull)}
                onClick={() => handleRsvp(status)}
                className={`rounded-md px-4 py-2 text-sm font-medium disabled:opacity-40 ${
                  myStatus === status ? 'bg-brand-600 text-white' : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
                title={status === 'GOING' && isFull ? 'This meetup is at full capacity.' : undefined}
              >
                {status === 'GOING' && isFull ? 'Full' : status.charAt(0) + status.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-ink">Attendees</h2>
        {attendees.length === 0 ? (
          <p className="text-sm text-slate-500">No one has RSVP'd yet.</p>
        ) : (
          <ul className="space-y-2">
            {attendees.map((a) => (
              <li key={a.id} className="flex items-center justify-between text-sm">
                <span className="text-slate-700">{a.name}</span>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
