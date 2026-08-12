'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiRequestError } from '@/lib/api';
import { useAuth } from '@/lib/AuthContext';
import { Category, Meetup } from '@/lib/types';
import { ErrorBanner } from '@/components/ErrorBanner';

export default function CreateMeetupPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    title: '', description: '', categoryId: '', eventDate: '', startTime: '', endTime: '',
    locationName: '', address: '', capacity: '0',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch<Category[]>('/categories').then(setCategories).catch(() => {});
  }, []);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="text-slate-600">You must be logged in to create a meetup.</p>
      </div>
    );
  }

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const meetup = await apiFetch<Meetup>('/meetups', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          categoryId: form.categoryId ? Number(form.categoryId) : null,
          eventDate: form.eventDate,
          startTime: form.startTime,
          endTime: form.endTime,
          locationName: form.locationName,
          address: form.address,
          capacity: Number(form.capacity) || 0,
        }),
      });
      router.push(`/meetups/${meetup.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to create meetup.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-6 text-2xl font-semibold text-ink">Create a Meetup</h1>
      <ErrorBanner message={error} />
      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <Field label="Title">
          <input required maxLength={150} value={form.title} onChange={(e) => update('title', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Description">
          <textarea required minLength={10} rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Category">
          <select value={form.categoryId} onChange={(e) => update('categoryId', e.target.value)} className={inputCls}>
            <option value="">None</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Date">
            <input required type="date" value={form.eventDate} onChange={(e) => update('eventDate', e.target.value)} className={inputCls} />
          </Field>
          <Field label="Start time">
            <input required type="time" value={form.startTime} onChange={(e) => update('startTime', e.target.value)} className={inputCls} />
          </Field>
          <Field label="End time">
            <input required type="time" value={form.endTime} onChange={(e) => update('endTime', e.target.value)} className={inputCls} />
          </Field>
        </div>
        <Field label="Location name">
          <input required value={form.locationName} onChange={(e) => update('locationName', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Address">
          <input required value={form.address} onChange={(e) => update('address', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Capacity (0 = unlimited)">
          <input type="number" min={0} value={form.capacity} onChange={(e) => update('capacity', e.target.value)} className={inputCls} />
        </Field>
        <button type="submit" disabled={submitting} className="w-full rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
          {submitting ? 'Creating…' : 'Create Meetup'}
        </button>
      </form>
    </div>
  );
}

const inputCls = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}
