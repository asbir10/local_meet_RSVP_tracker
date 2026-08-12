'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, ApiRequestError } from '@/lib/api';
import { useAuth } from '@/lib/AuthContext';
import { Meetup } from '@/lib/types';
import { ErrorBanner } from '@/components/ErrorBanner';

export default function MyMeetupsPage() {
  const { user, loading: authLoading } = useAuth();
  const [meetups, setMeetups] = useState<Meetup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setLoading(false); return; }
    apiFetch<Meetup[]>('/meetups/mine')
      .then(setMeetups)
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Unable to load your meetups.'))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  if (!authLoading && !user) return <p className="text-slate-600">You must be logged in to view your meetups.</p>;
  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-ink">My Meetups</h1>
        <Link href="/create-meetup" className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
          + Create Meetup
        </Link>
      </div>

      <ErrorBanner message={error} />

      {meetups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center">
          <p className="mb-3 text-slate-600">You haven't created any meetups.</p>
          <Link href="/create-meetup" className="text-brand-600 hover:underline">Create one now</Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Going</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {meetups.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-medium text-ink">{m.title}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(m.event_date).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-slate-500">{m.going_count}{m.capacity > 0 ? `/${m.capacity}` : ''}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${
                      m.status === 'PUBLISHED' ? 'bg-green-100 text-green-800' :
                      m.status === 'CANCELLED' ? 'bg-red-100 text-red-800' : 'bg-slate-200 text-slate-700'
                    }`}>{m.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/meetups/${m.id}`} className="text-brand-600 hover:underline">View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
