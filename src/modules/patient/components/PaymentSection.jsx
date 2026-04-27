import React from 'react';

function formatModeLabel(mode) {
  const normalized = String(mode || '').trim().toLowerCase();
  if (!normalized) return 'Consultation';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export default function PaymentSection({
  doctor,
  consultationMode,
  consultationType,
  selectedDate,
  selectedTime,
  accessStatus,
  preparedPayload,
  canContinue = false,
  onUnlockConsultation,
}) {
  if (!doctor) return null;

  const timingLabel = consultationType === 'scheduled'
    ? `${selectedDate || 'Select date'}${selectedTime ? ` | ${selectedTime}` : ''}`
    : 'Consult now';

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Step 3</p>
          <h3 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">Free Access</h3>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Doctor selection is already locked to {doctor.name}. Confirm the free follow-up and continue inside the same dashboard.
          </p>
        </div>
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-right">
          <p className="text-sm font-semibold text-teal-700">Consultation Fee</p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">Free</p>
          <p className="mt-1 text-xs font-medium text-slate-500">No invoice or platform charge</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:gap-4 lg:grid-cols-3">
        <SummaryTile label="Doctor" value={doctor.name} caption={doctor.specialty} />
        <SummaryTile label="Mode" value={formatModeLabel(consultationMode)} caption={`Same doctor follow-up`} />
        <SummaryTile label="Timing" value={consultationType === 'scheduled' ? 'Scheduled' : 'Instant'} caption={timingLabel} />
      </div>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-sm text-slate-500">
          {accessStatus === 'ready'
            ? 'Your consultation workspace is unlocked below.'
            : 'No payment, redirect, invoice, or doctor reselection is required.'}
        </div>

        <button
          type="button"
          onClick={onUnlockConsultation}
          disabled={!canContinue || accessStatus === 'ready'}
          className="rounded-2xl bg-teal-600 px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {accessStatus === 'ready'
            ? 'Consultation Ready'
            : consultationType === 'scheduled'
              ? 'Confirm Free Schedule'
              : 'Continue Free'}
        </button>
      </div>

      {preparedPayload && (
        <div className="mt-6 rounded-[24px] border border-slate-200 bg-slate-950 p-5 text-sm text-slate-100 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-300">Prepared Request Payload</p>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-sm leading-6">
            {JSON.stringify(preparedPayload, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

function SummaryTile({ label, value, caption }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</p>
      <p className="mt-2 sm:mt-3 text-base sm:text-lg font-semibold text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{caption}</p>
    </div>
  );
}
