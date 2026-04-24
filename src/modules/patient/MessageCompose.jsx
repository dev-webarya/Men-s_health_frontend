import React, { useState } from 'react';
import { Paperclip } from 'lucide-react';

export default function MessageCompose({
  doctor,
  concernCategory = '',
  defaultSubject = '',
  defaultMessage = '',
  ctaLabel = 'Send Secure Message',
  onSubmit,
  onCancel,
}) {
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState(defaultMessage);
  const [files, setFiles] = useState([]);

  const handleUpload = (event) => {
    const nextFiles = Array.from(event.target.files || []);
    setFiles((prev) => [...prev, ...nextFiles]);
  };

  const handleRemove = (index) => {
    setFiles((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  const handleSubmit = () => {
    if (!message.trim()) return;
    onSubmit?.({
      subject: subject.trim(),
      message: message.trim(),
      files,
    });
  };

  return (
    <div className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Compose Secure Message</h3>
        <p className="mt-1 text-sm text-slate-500">
          Keep it clear and specific. Your alias, attachments, and prior thread context stay protected.
        </p>
      </div>

      {doctor && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Selected Doctor</p>
          <p className="mt-2 text-sm font-semibold text-slate-900">{doctor.name}</p>
          <p className="mt-1 text-xs text-slate-500">{doctor.specialty}</p>
          {concernCategory && <p className="mt-2 text-xs text-slate-500">Concern: {concernCategory}</p>}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Subject (optional)</label>
        <input
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="Short neutral title"
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition-colors focus:border-teal-500"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Message</label>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={8}
          placeholder="Describe your concern, symptoms, duration, triggers, and any tests or treatment tried so far."
          className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition-colors focus:border-teal-500"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Attachments</label>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
          <Paperclip className="h-4 w-4" />
          Upload files
          <input type="file" multiple className="hidden" onChange={handleUpload} />
        </label>

        {files.length > 0 && (
          <div className="mt-3 space-y-2">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
              >
                <div>
                  <p className="text-sm font-medium text-slate-700">{file.name}</p>
                  <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(0)} KB</p>
                </div>
                <button
                  onClick={() => handleRemove(index)}
                  className="text-xs font-semibold text-red-500 hover:text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        {onCancel && (
          <button
            onClick={onCancel}
            className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          onClick={handleSubmit}
          disabled={!message.trim()}
          className="flex-1 rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:opacity-50"
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}
