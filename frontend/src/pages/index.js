import Link from 'next/link';
import RequirementForm from '../components/RequirementForm';

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto mb-6 flex max-w-3xl items-center justify-between px-4">
        <h1 className="text-lg font-semibold text-slate-900">OpelsoftDT · Recruiter console</h1>
        <Link
          href="/PublicJobs"
          className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          View public job feed →
        </Link>
      </div>
      <RequirementForm onCreated={() => {}} />
    </div>
  );
}
