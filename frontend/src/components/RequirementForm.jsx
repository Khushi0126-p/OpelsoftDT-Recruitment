import { useState, useCallback, useRef } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const WORK_TYPES = [
  { value: 'onsite', label: 'Onsite' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
];

const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'active', label: 'Active' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'on hold', label: 'On Hold' },
  { value: 'closed', label: 'Closed' },
];

const INITIAL_FORM = {
  jobTitle: '',
  client: '',
  location: '',
  contractDuration: '',
  rate: '',
  owner: '',
  sourceContact: '',
  notes: '',
  workType: 'onsite',
  status: 'new',
  compiledJD: '',
};

export default function RequirementForm({ onCreated }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [parseError, setParseError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const uploadAndParse = useCallback(async (file) => {
    if (!file) return;

    const validExtensions = ['.pdf', '.docx'];
    const lowerName = file.name.toLowerCase();
    const isValid = validExtensions.some((ext) => lowerName.endsWith(ext));

    if (!isValid) {
      setParseError('Please upload a PDF or DOCX file.');
      return;
    }

    setParseError('');
    setIsParsing(true);
    setFileName(file.name);

    try {
      const formData = new FormData();
      formData.append('jdFile', file);

      const response = await fetch(`${API_BASE}/requirements/parse-jd`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to parse the document.');
      }

      setForm((prev) => ({ ...prev, compiledJD: data.text }));
    } catch (err) {
      setParseError(err.message || 'Something went wrong while parsing the file.');
      setFileName('');
    } finally {
      setIsParsing(false);
    }
  }, []);

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    uploadAndParse(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    uploadAndParse(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess(false);

    if (!form.jobTitle.trim() || !form.client.trim()) {
      setSubmitError('Job title and client/vendor are required.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/requirements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save the requirement.');
      }

      setSubmitSuccess(true);
      setForm(INITIAL_FORM);
      setFileName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onCreated) onCreated(data.data);
    } catch (err) {
      setSubmitError(err.message || 'Something went wrong while saving.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-6 border-b border-slate-100 pb-6">
        <h2 className="text-xl font-semibold text-slate-900">New Job Requirement</h2>
        <p className="mt-1 text-sm text-slate-500">
          Fill in the details below or upload a JD to auto-populate the description.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core fields */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Job Title" required>
            <input
              type="text"
              name="jobTitle"
              value={form.jobTitle}
              onChange={handleChange}
              placeholder="e.g. Senior React Developer"
              className="input"
              required
            />
          </Field>

          <Field label="Client / Vendor">
            <input
              type="text"
              name="client"
              value={form.client}
              onChange={handleChange}
              placeholder="e.g. Acme Corp"
              className="input"
            />
          </Field>

          <Field label="Location">
            <input
              type="text"
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g. Austin, TX"
              className="input"
            />
          </Field>

          <Field label="Work Type">
            <select name="workType" value={form.workType} onChange={handleChange} className="input">
              {WORK_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Contract Duration">
            <input
              type="text"
              name="contractDuration"
              value={form.contractDuration}
              onChange={handleChange}
              placeholder="e.g. 6 months, W2"
              className="input"
            />
          </Field>

          <Field label="Rate">
            <input
              type="text"
              name="rate"
              value={form.rate}
              onChange={handleChange}
              placeholder="e.g. $65/hr"
              className="input"
            />
          </Field>

          <Field label="Owner">
            <input
              type="text"
              name="owner"
              value={form.owner}
              onChange={handleChange}
              placeholder="Recruiter assigned"
              className="input"
            />
          </Field>

          <Field label="Status">
            <select name="status" value={form.status} onChange={handleChange} className="input">
              {STATUSES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Source Contact" className="sm:col-span-2">
            <input
              type="text"
              name="sourceContact"
              value={form.sourceContact}
              onChange={handleChange}
              placeholder="Name, email, or phone of the point of contact"
              className="input"
            />
          </Field>
        </div>

        {/* JD upload zone */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Job Description File
          </label>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              isDragging
                ? 'border-indigo-400 bg-indigo-50'
                : 'border-slate-300 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <svg
              className="mb-2 h-8 w-8 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
              />
            </svg>

            {isParsing ? (
              <p className="text-sm font-medium text-indigo-600">Parsing document…</p>
            ) : fileName ? (
              <p className="text-sm font-medium text-slate-700">{fileName}</p>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-600">
                  Drop a PDF or DOCX here, or click to browse
                </p>
                <p className="mt-1 text-xs text-slate-400">Up to 10MB</p>
              </>
            )}
          </div>
          {parseError && <p className="mt-2 text-sm text-red-600">{parseError}</p>}
        </div>

        {/* Compiled JD textarea */}
        <Field label="Compiled Job Description">
          <textarea
            name="compiledJD"
            value={form.compiledJD}
            onChange={handleChange}
            rows={10}
            placeholder="Upload a file above to auto-fill, or type/paste the JD here directly."
            className="input resize-y font-mono text-sm leading-relaxed"
          />
        </Field>

        <Field label="Internal Notes">
          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            rows={3}
            placeholder="Anything the team should know that isn't part of the public listing"
            className="input resize-y"
          />
        </Field>

        {submitError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {submitError}
          </div>
        )}
        {submitSuccess && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            Requirement saved successfully.
          </div>
        )}

        <div className="flex justify-end border-t border-slate-100 pt-6">
          <button
            type="submit"
            disabled={isSubmitting || isParsing}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            {isSubmitting ? 'Saving…' : 'Save Requirement'}
          </button>
        </div>
      </form>

      {/* Shared input styling, scoped locally via Tailwind's @apply-free approach */}
      <style jsx>{`
        .input {
          width: 100%;
          border-radius: 0.5rem;
          border: 1px solid #cbd5e1;
          background-color: white;
          padding: 0.55rem 0.75rem;
          font-size: 0.875rem;
          color: #0f172a;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .input:focus {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
        }
      `}</style>
    </div>
  );
}

function Field({ label, required, className = '', children }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}
