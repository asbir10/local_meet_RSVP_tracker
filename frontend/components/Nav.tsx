'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/AuthContext';

export default function Nav() {
  const { user, logout, loading } = useAuth();

  return (
    <nav className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/meetups" className="text-lg font-semibold text-ink">
          LocalMeet
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/meetups" className="text-slate-600 hover:text-ink">Browse</Link>
          {!loading && user && (
            <>
              <Link href="/create-meetup" className="text-slate-600 hover:text-ink">Create</Link>
              <Link href="/my-meetups" className="text-slate-600 hover:text-ink">My Meetups</Link>
              <span className="text-slate-400">|</span>
              <span className="text-slate-500">{user.name}</span>
              <button
                onClick={() => logout()}
                className="rounded-md border border-slate-300 px-3 py-1 text-slate-700 hover:bg-slate-100"
              >
                Log out
              </button>
            </>
          )}
          {!loading && !user && (
            <Link href="/login" className="rounded-md bg-brand-500 px-3 py-1.5 text-white hover:bg-brand-600">
              Log in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
