'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { apiFetchWithMeta, apiFetch } from '@/lib/api';
import { Meetup, Category } from '@/lib/types';
import { ErrorBanner } from '@/components/ErrorBanner';

export default function MeetupsPage() {
  const [meetups, setMeetups] = useState<Meetup[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (categoryId) params.set('categoryId', categoryId);
      params.set('page', String(page));
      params.set('limit', '9');
      const result = await apiFetchWithMeta<Meetup[]>(`/meetups?${params.toString()}`);
      setMeetups(result.data);
      setTotalPages(result.pagination?.totalPages || 1);
    } catch {
      setError('Unable to load meetups right now.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    apiFetch<Category[]>('/categories').then(setCategories).catch(() => {});
  }, []);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-ink">Upcoming Meetups</h1>
        <Link href="/create-meetup" className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
          + Create Meetup
        </Link>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <input
          value={search}
          onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          placeholder="Search by title, description, or location…"
          className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <select
          value={categoryId}
          onChange={(e) => { setPage(1); setCategoryId(e.target.value); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <p className="text-sm text-slate-500">Loading meetups…</p>
      ) : meetups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center">
          <p className="mb-3 text-slate-600">No meetups match your search yet.</p>
          <Link href="/create-meetup" className="text-brand-600 hover:underline">Be the first to create one</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {meetups.map((m) => (
            <Link
              key={m.id}
              href={`/meetups/${m.id}`}
              className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              {m.category_name && (
                <span className="mb-2 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                  {m.category_name}
                </span>
              )}
              <h3 className="mb-1 font-semibold text-ink">{m.title}</h3>
              <p className="mb-2 text-xs text-slate-500">
                {new Date(m.event_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · {m.start_time.slice(0, 5)}
              </p>
              <p className="mb-3 text-sm text-slate-600">{m.location_name}</p>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Hosted by {m.creator_name}</span>
                <span>{m.going_count} going{m.capacity > 0 ? ` / ${m.capacity}` : ''}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-slate-500">Page {page} of {totalPages}</span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
