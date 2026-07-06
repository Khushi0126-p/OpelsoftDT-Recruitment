import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

function formatDate(iso) {
  if (!iso) return 'Not available';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function buildBulletPoints(text = '') {
  const lines = text
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const bullets = lines.filter((line) => /^([•\-\u2022]|\d+[.)])\s+/.test(line));

  if (bullets.length >= 2) {
    return bullets.slice(0, 6).map((line) => line.replace(/^([•\-\u2022]|\d+[.)])\s+/, ''));
  }

  return lines.slice(0, 4).filter((line) => line.length > 20);
}

export default function JobDetailsPage() {
  const router = useRouter();
  const { id } = router.query;
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [formState, setFormState] = useState({
    candidateName: '',
    email: '',
    phone: '',
    currentLocation: '',
    experience: '',
    currentCompany: '',
    currentCtc: '',
    expectedCtc: '',
    noticePeriod: '',
    linkedin: '',
    portfolio: '',
    coverLetter: '',
    certification: false,
  });
  const [resumeFile, setResumeFile] = useState(null);
  const [submitState, setSubmitState] = useState({ isSubmitting: false, message: '', isSuccess: false });

  useEffect(() => {
    if (!id) return;

    let isMounted = true;

    async function fetchJob() {
      try {
        setIsLoading(true);
        setError('');
        const response = await fetch(`${API_BASE}/requirements/${id}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Failed to load the job.');
        }

        if (isMounted) {
          setJob(data.data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Something went wrong while loading the job.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchJob();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const bulletPoints = useMemo(() => buildBulletPoints(job?.compiledJD || ''), [job]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormState((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitState({ isSubmitting: true, message: '', isSuccess: false });

    try {
      const formData = new FormData();
      formData.append('candidateName', formState.candidateName);
      formData.append('email', formState.email);
      formData.append('phone', formState.phone);
      formData.append('currentLocation', formState.currentLocation);
      formData.append('experience', formState.experience);
      formData.append('currentCompany', formState.currentCompany);
      formData.append('currentCtc', formState.currentCtc);
      formData.append('expectedCtc', formState.expectedCtc);
      formData.append('noticePeriod', formState.noticePeriod);
      formData.append('linkedin', formState.linkedin);
      formData.append('portfolio', formState.portfolio);
      formData.append('coverLetter', formState.coverLetter);
      if (resumeFile) {
        formData.append('resume', resumeFile);
      }

      const response = await fetch(`${API_BASE}/requirements/${id}/apply`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to submit your application right now.');
      }

      setSubmitState({ isSubmitting: false, message: data.message || 'Application submitted successfully.', isSuccess: true });
      setShowApplyForm(false);
      setFormState({
        candidateName: '',
        email: '',
        phone: '',
        currentLocation: '',
        experience: '',
        currentCompany: '',
        currentCtc: '',
        expectedCtc: '',
        noticePeriod: '',
        linkedin: '',
        portfolio: '',
        coverLetter: '',
        certification: false,
      });
      setResumeFile(null);
    } catch (err) {
      setSubmitState({ isSubmitting: false, message: err.message || 'Unable to submit your application right now.', isSuccess: false });
    }
  };

  if (isLoading) {
    return <PageShell><LoadingState /></PageShell>;
  }

  if (error) {
    return (
      <PageShell>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
          <h1 className="text-2xl font-semibold">404</h1>
          <p className="mt-2 text-sm">{error}</p>
          <Link href="/PublicJobs" className="mt-5 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-500">
            ← Back to public jobs
          </Link>
        </div>
      </PageShell>
    );
  }

  if (!job) {
    return (
      <PageShell>
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
          <h1 className="text-2xl font-semibold text-slate-900">Job not found.</h1>
          <p className="mt-2">The requested position is no longer available.</p>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-600">{job.client || 'Opportunity'}</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">{job.jobTitle}</h1>
            <div className="mt-4 flex flex-wrap gap-2 text-sm text-slate-600">
              {job.location && <Badge>{job.location}</Badge>}
              {job.workType && <Badge>{job.workType}</Badge>}
              {job.contractDuration && <Badge>{job.contractDuration}</Badge>}
              {job.rate && <Badge>{job.rate}</Badge>}
              <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{job.status}</span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <div>Posted {formatDate(job.createdAt)}</div>
            {job.owner && <div className="mt-1">Owner: {job.owner}</div>}
            {job.sourceContact && <div className="mt-1">Contact: {job.sourceContact}</div>}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_0.8fr]">
          <div>
            <Section title="About this role">
              <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {job.compiledJD || 'A detailed job description will be shared with shortlisted candidates.'}
              </p>
            </Section>

            <Section title="Responsibilities">
              {bulletPoints.length > 0 ? (
                <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-slate-700">
                  {bulletPoints.map((point) => <li key={point}>{point}</li>)}
                </ul>
              ) : (
                <p className="text-sm leading-7 text-slate-700">Review the full description for responsibilities and expectations.</p>
              )}
            </Section>

            <Section title="Required Skills">
              <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-slate-700">
                <li>Relevant experience aligned to the role and domain.</li>
                <li>Strong communication and collaboration abilities.</li>
                <li>Ability to learn quickly and work with cross-functional teams.</li>
              </ul>
            </Section>

            <Section title="Preferred Skills">
              <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-slate-700">
                <li>Experience with similar product or delivery environments.</li>
                <li>Exposure to agile delivery practices.</li>
                <li>Portfolio or project evidence that demonstrates strong execution.</li>
              </ul>
            </Section>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="text-lg font-semibold text-slate-900">Ready to apply?</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              Share your background and upload your resume to be considered for this role.
            </p>
            <button
              type="button"
              onClick={() => setShowApplyForm((prev) => !prev)}
              className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
            >
              {showApplyForm ? 'Hide application form' : 'Apply Now'}
            </button>
            <Link href="/PublicJobs" className="mt-3 inline-flex text-sm font-semibold text-slate-600 hover:text-indigo-600">
              ← Back to all jobs
            </Link>
          </div>
        </div>

        {showApplyForm && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Application form</h2>
            <p className="mt-2 text-sm text-slate-600">Complete the form below and upload your resume.</p>

            <form onSubmit={handleSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
              <Input label="Full Name" name="candidateName" value={formState.candidateName} onChange={handleInputChange} required />
              <Input label="Email" type="email" name="email" value={formState.email} onChange={handleInputChange} required />
              <Input label="Phone Number" name="phone" value={formState.phone} onChange={handleInputChange} required />
              <Input label="Current Location" name="currentLocation" value={formState.currentLocation} onChange={handleInputChange} />
              <Input label="Years of Experience" name="experience" value={formState.experience} onChange={handleInputChange} />
              <Input label="Current Company" name="currentCompany" value={formState.currentCompany} onChange={handleInputChange} />
              <Input label="Current CTC" name="currentCtc" value={formState.currentCtc} onChange={handleInputChange} />
              <Input label="Expected CTC" name="expectedCtc" value={formState.expectedCtc} onChange={handleInputChange} />
              <Input label="Notice Period" name="noticePeriod" value={formState.noticePeriod} onChange={handleInputChange} />
              <Input label="LinkedIn URL" name="linkedin" value={formState.linkedin} onChange={handleInputChange} />
              <Input label="Portfolio URL" name="portfolio" value={formState.portfolio} onChange={handleInputChange} />

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Resume Upload</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Cover Letter</label>
                <textarea
                  name="coverLetter"
                  value={formState.coverLetter}
                  onChange={handleInputChange}
                  rows={5}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="md:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <label className="flex items-start gap-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    name="certification"
                    checked={formState.certification}
                    onChange={handleInputChange}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    required
                  />
                  <span>I certify the information provided is correct.</span>
                </label>
              </div>

              <div className="md:col-span-2 flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={submitState.isSubmitting}
                  className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
                >
                  {submitState.isSubmitting ? 'Submitting…' : 'Submit Application'}
                </button>
                {submitState.message && (
                  <p className={`text-sm ${submitState.isSuccess ? 'text-emerald-600' : 'text-red-600'}`}>
                    {submitState.message}
                  </p>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </PageShell>
  );
}

function PageShell({ children }) {
  return <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">{children}</div>;
}

function Section({ title, children }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Badge({ children }) {
  return <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{children}</span>;
}

function Input({ label, name, value, onChange, type = 'text', required = false }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
      />
    </div>
  );
}

function LoadingState() {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
      <div className="mt-4 h-8 w-3/4 animate-pulse rounded bg-slate-200" />
      <div className="mt-6 h-4 w-full animate-pulse rounded bg-slate-100" />
      <div className="mt-2 h-4 w-5/6 animate-pulse rounded bg-slate-100" />
      <div className="mt-8 h-32 animate-pulse rounded-2xl bg-slate-50" />
    </div>
  );
}
