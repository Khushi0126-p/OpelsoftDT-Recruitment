import Link from 'next/link';
import { useEffect, useState, useMemo } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const WORK_TYPE_STYLES = {
  onsite: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  remote: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  hybrid: 'bg-sky-50 text-sky-700 ring-sky-600/20',
};

const STATUS_STYLES = {
  new: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  submitted: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

export default function PublicJobs() {
  const [requirements, setRequirements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function fetchRequirements() {
      try {
        const response = await fetch(`${API_BASE}/requirements/public`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Failed to load open positions.');
        }

        if (isMounted) setRequirements(data.data);
      } catch (err) {
        if (isMounted) setError(err.message || 'Something went wrong while loading jobs.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchRequirements();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredRequirements = useMemo(() => {
    if (!searchTerm.trim()) return requirements;
    const term = searchTerm.toLowerCase();
    return requirements.filter(
      (r) =>
        r.jobTitle?.toLowerCase().includes(term) ||
        r.client?.toLowerCase().includes(term) ||
        r.location?.toLowerCase().includes(term) ||
        r.workType?.toLowerCase().includes(term)
    );
  }, [requirements, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
            OpelsoftDT
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Open Positions
          </h1>
          <p className="mt-2 max-w-2xl text-slate-500">
            Current requirements from our recruiting team. Reach out through the contact
            details on any listing to apply or refer a candidate.
          </p>

          <div className="mt-6 max-w-md">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, client, or location"
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition-shadow focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-6xl px-6 py-10">
        {isLoading && <LoadingState />}

        {!isLoading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center text-red-700">
            {error}
          </div>
        )}

        {!isLoading && !error && filteredRequirements.length === 0 && (
          <EmptyState hasSearch={!!searchTerm.trim()} />
        )}

        {!isLoading && !error && filteredRequirements.length > 0 && (
          <>
            <p className="mb-4 text-sm text-slate-500">
              {filteredRequirements.length} open position
              {filteredRequirements.length !== 1 ? 's' : ''}
            </p>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {filteredRequirements.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function JobCard({ job }) {
  const workTypeStyle = WORK_TYPE_STYLES[job.workType] || WORK_TYPE_STYLES.onsite;
  const statusStyle = STATUS_STYLES[job.status] || STATUS_STYLES.new;
  const postedDate = job.createdAt
    ? new Date(job.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  return (
    <Link
      href={`/jobs/${job.id}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">{job.jobTitle}</h2>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyle}`}
        >
          {job.status}
        </span>
      </div>

      <p className="mt-1 text-sm font-medium text-slate-500">{job.client}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${workTypeStyle}`}
        >
          {job.workType}
        </span>
        {job.location && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">
            📍 {job.location}
          </span>
        )}
        {job.contractDuration && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">
            ⏱ {job.contractDuration}
          </span>
        )}
        {job.rate && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">
            💲 {job.rate}
          </span>
        )}
      </div>

      {job.compiledJD && (
        <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-slate-600">
          {job.compiledJD}
        </p>
      )}

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        {postedDate && <span className="text-xs text-slate-400">Posted {postedDate}</span>}
        <span className="text-sm font-semibold text-indigo-600 transition-colors group-hover:text-indigo-500">
          View details →
        </span>
      </div>
    </Link>
  );
}

function LoadingState() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div className="h-4 w-2/3 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-1/3 rounded bg-slate-100" />
          <div className="mt-5 flex gap-2">
            <div className="h-5 w-16 rounded-full bg-slate-100" />
            <div className="h-5 w-20 rounded-full bg-slate-100" />
          </div>
          <div className="mt-4 h-3 w-full rounded bg-slate-100" />
          <div className="mt-2 h-3 w-5/6 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ hasSearch }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <p className="text-lg font-medium text-slate-700">
        {hasSearch ? 'No positions match your search' : 'No open positions right now'}
      </p>
      <p className="mt-1 text-sm text-slate-500">
        {hasSearch
          ? 'Try a different job title, client, or location.'
          : 'Check back soon — new requirements are posted regularly.'}
      </p>
    </div>
  );
}
