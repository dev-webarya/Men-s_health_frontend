import React, { useMemo, useState } from 'react';
import { Eye, Upload } from 'lucide-react';
import { REPORTS as DEFAULT_REPORTS } from './patientPanelData';

const TYPE_STYLES = {
  'Lab Report': 'bg-blue-100 text-blue-700',
  Consultation: 'bg-emerald-100 text-emerald-700',
  Prescription: 'bg-purple-100 text-purple-700',
};

export default function PatientReports() {
  const [reports, setReports] = useState(DEFAULT_REPORTS);
  const [selectedId, setSelectedId] = useState(DEFAULT_REPORTS[0]?.id || null);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    name: '',
    type: 'Lab Report',
    sensitive: true,
    fileName: '',
  });

  const selected = useMemo(
    () => reports.find((item) => item.id === selectedId) || null,
    [reports, selectedId]
  );

  const handleUpload = () => {
    const newReport = {
      id: Date.now(),
      name: uploadForm.name || uploadForm.fileName || 'Uploaded document',
      doctor: 'Self uploaded',
      date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      type: uploadForm.type,
      size: 'Pending',
      sensitivity: uploadForm.sensitive ? 'Sensitive' : 'Normal',
      preview: 'Uploaded document preview will appear here once backend storage is connected.',
      relatedConcern: 'Uploaded by patient',
      sharedWith: 'Only you',
      visibility: uploadForm.sensitive ? 'Restricted to your approval' : 'Available when attached to a consultation',
      tags: ['Uploaded'],
    };
    const nextReports = [newReport, ...reports];
    setReports(nextReports);
    setSelectedId(newReport.id);
    setShowUpload(false);
    setUploadForm({ name: '', type: 'Lab Report', sensitive: true, fileName: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Reports & Documents</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Store private lab reports, consultation summaries, prescriptions, and self-uploaded files in one place.
          </p>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center gap-2 rounded-2xl border border-teal-200 px-4 py-3 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-50"
        >
          <Upload className="h-4 w-4" />
          Upload document
        </button>
      </div>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        <div className="space-y-3">
          {reports.map((report) => (
            <button
              key={report.id}
              onClick={() => setSelectedId(report.id)}
              className={`w-full rounded-[24px] border p-4 text-left transition-colors ${
                selectedId === report.id
                  ? 'border-teal-300 bg-white shadow-sm'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900">{report.name}</p>
                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${TYPE_STYLES[report.type]}`}>
                  {report.type}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500">{report.doctor}</p>
              <p className="mt-3 text-sm text-slate-600">{report.relatedConcern}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-slate-400">{report.date}</span>
                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                  report.sensitivity === 'Sensitive' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                }`}>
                  {report.sensitivity}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2">
          {selected && (
            <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TYPE_STYLES[selected.type]}`}>
                      {selected.type}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      selected.sensitivity === 'Sensitive' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {selected.sensitivity}
                    </span>
                  </div>
                  <h2 className="mt-3 text-2xl font-bold text-slate-900">{selected.name}</h2>
                  <p className="mt-1 text-sm text-slate-500">{selected.doctor}</p>
                </div>
                <button className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">
                  <Eye className="h-4 w-4" />
                  Preview file
                </button>
              </div>

              <div className="mt-5 space-y-2 text-sm text-slate-700">
                <p><span className="font-semibold text-slate-900">Date:</span> {selected.date}</p>
                <p><span className="font-semibold text-slate-900">Size:</span> {selected.size}</p>
                <p><span className="font-semibold text-slate-900">Visibility:</span> {selected.visibility}</p>
                <p><span className="font-semibold text-slate-900">Shared With:</span> {selected.sharedWith}</p>
                <p><span className="font-semibold text-slate-900">Linked Concern:</span> {selected.relatedConcern}</p>
              </div>

              <div className="mt-5">
                <p className="text-sm font-semibold text-slate-900">Preview</p>
                <p className="mt-2 text-sm leading-7 text-slate-700">{selected.preview}</p>
              </div>

              <div className="mt-5">
                <p className="text-sm font-semibold text-slate-900">Tags</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selected.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-sm font-semibold text-slate-900">Privacy Reminder</p>
                <p className="mt-1 text-sm leading-6 text-slate-700">
                  Sensitive files remain clearly marked in the panel so you can decide when to share them with a doctor during a consultation.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-xl">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Upload Document</h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                Tag sensitive files clearly so they remain protected and easy to identify in your records.
              </p>
            </div>
            <div className="mt-5 space-y-4">
              <input
                value={uploadForm.name}
                onChange={(event) => setUploadForm((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Document title"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
              />
              <select
                value={uploadForm.type}
                onChange={(event) => setUploadForm((prev) => ({ ...prev, type: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
              >
                <option>Lab Report</option>
                <option>Consultation</option>
                <option>Prescription</option>
              </select>
              <label className="block cursor-pointer rounded-2xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500 transition-colors hover:bg-slate-50">
                {uploadForm.fileName || 'Choose file to upload'}
                <input
                  type="file"
                  className="hidden"
                  onChange={(event) => setUploadForm((prev) => ({ ...prev, fileName: event.target.files?.[0]?.name || '' }))}
                />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Mark as Sensitive</p>
                  <p className="text-xs text-slate-500">Use for private lab reports or intimate medical documents.</p>
                </div>
                <input
                  type="checkbox"
                  checked={uploadForm.sensitive}
                  onChange={(event) => setUploadForm((prev) => ({ ...prev, sensitive: event.target.checked }))}
                  className="h-4 w-4"
                />
              </label>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowUpload(false)}
                className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                className="flex-1 rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              >
                Upload
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

