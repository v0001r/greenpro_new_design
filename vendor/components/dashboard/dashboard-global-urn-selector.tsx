'use client';

import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StatusPill } from '@/components/portal-shell';
import { cn } from '@/lib/cn';

const ALL = 'all';

export function DashboardGlobalUrnSelector({
  urn,
  urnOptions,
  statusLabel,
  statusTone,
  onUrnChange,
}: {
  urn: string;
  urnOptions: string[];
  statusLabel: string;
  statusTone: 'pending' | 'info' | 'success';
  onUrnChange: (urn: string) => void;
}) {
  const [query, setQuery] = useState('');

  const matchingUrns = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return urnOptions;
    return urnOptions.filter((u) => u.toLowerCase().includes(q));
  }, [query, urnOptions]);

  const applySearchSelection = () => {
    const q = query.trim();
    if (!q) return;
    if (matchingUrns.length === 1) {
      onUrnChange(matchingUrns[0]!);
      setQuery('');
      return;
    }
    const exact = urnOptions.find((u) => u.toLowerCase() === q.toLowerCase());
    if (exact) {
      onUrnChange(exact);
      setQuery('');
    }
  };

  return (
    <section className="rounded-lg border border-primary/20 bg-primary-soft/20 px-4 py-4 shadow-ds-card">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Global URN selector</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Search or select a URN to sync Applications and Payments across the dashboard.
          </p>
          {urn ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold text-foreground">{urn}</span>
              <StatusPill tone={statusTone}>{statusLabel}</StatusPill>
            </div>
          ) : (
            <p className="mt-2 text-sm font-medium text-foreground">Showing all URN batches</p>
          )}
        </div>

        <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row lg:max-w-xl">
          <div className="relative w-full min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applySearchSelection();
                }
              }}
              placeholder="Search URN…"
              className="h-10 w-full rounded-md border border-border-subtle bg-surface pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              aria-label="Search URN"
            />
          </div>
          <select
            value={urn || ALL}
            onChange={(e) => {
              const v = e.target.value;
              onUrnChange(v === ALL ? '' : v);
              setQuery('');
            }}
            className="h-10 w-full rounded-md border border-border-subtle bg-surface px-3 text-sm sm:min-w-[220px]"
            aria-label="Select URN batch"
          >
            <option value={ALL}>All URN batches</option>
            {urnOptions.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      {query.trim() && matchingUrns.length > 0 ? (
        <ul className={cn('mt-3 flex flex-wrap gap-2 border-t border-border-subtle/80 pt-3')}>
          {matchingUrns.slice(0, 6).map((match) => (
            <li key={match}>
              <button
                type="button"
                onClick={() => {
                  onUrnChange(match);
                  setQuery('');
                }}
                className="rounded-full border border-border-subtle bg-surface px-3 py-1 font-mono text-xs font-medium text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft/40"
              >
                {match}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
