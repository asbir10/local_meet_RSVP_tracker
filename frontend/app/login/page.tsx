'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, ApiRequestError } from '@/lib/AuthContext';
import { ErrorBanner } from '@/components/ErrorBanner';

const DEMO_ACCOUNTS = [
  { email: 'alice@localmeet.test', password: 'DemoPass123!' },
  { email: 'bob@localmeet.test', password: 'DemoPass123!' },
  { email: 'admin@localmeet.test', password: 'AdminPass123!' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      router.push('/meetups');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to log in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-1 text-2xl font-semibold text-ink">LocalMeet</h1>
      <p className="mb-6 text-sm text-slate-500">Log in with a seeded account to continue.</p>

      <ErrorBanner message={error} />

      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            placeholder="alice@localmeet.test"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
        <p className="mb-2 font-medium text-slate-600">Demo accounts</p>
        {DEMO_ACCOUNTS.map((acc) => (
          <button
            key={acc.email}
            onClick={() => { setEmail(acc.email); setPassword(acc.password); }}
            className="block w-full rounded px-1 py-1 text-left hover:bg-slate-100"
            type="button"
          >
            {acc.email}
          </button>
        ))}
      </div>
    </div>
  );
}
