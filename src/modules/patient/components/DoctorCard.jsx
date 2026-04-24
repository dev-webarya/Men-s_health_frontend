import React from 'react';

const STATUS_STYLES = {
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Ongoing: 'bg-amber-50 text-amber-700 border-amber-200',
};

export default function DoctorCard({
  doctor,
  isSelected = false,
  onSelect,
  onContinue,
}) {
  if (!doctor) return null;

  const initials = doctor.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`rounded-[28px] border bg-white p-5 shadow-sm transition-all ${
        isSelected
          ? 'border-teal-300 shadow-md ring-2 ring-teal-100'
          : 'border-slate-200 hover:border-teal-200 hover:shadow-md'
      }`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <button
          type="button"
          onClick={onSelect}
          className="flex min-w-0 flex-1 items-start gap-4 text-left"
        >
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-teal-100 bg-teal-50 text-lg font-bold text-teal-700">
            {initials}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {doctor.isLastConsulted && (
                <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                  Last consulted
                </span>
              )}
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[doctor.status] || 'border-slate-200 bg-slate-50 text-slate-700'}`}>
                {doctor.status}
              </span>
            </div>

            <h3 className="mt-4 text-xl font-bold text-slate-900">{doctor.name}</h3>
            <p className="mt-1 text-base text-slate-600">{doctor.specialty}</p>

            <div className="mt-4 grid gap-3 text-sm text-slate-500 sm:grid-cols-3">
              <div>
                <p className="font-semibold text-slate-900">Last consultation</p>
                <p className="mt-1">{doctor.lastConsultationDate}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">Mode</p>
                <p className="mt-1">{doctor.lastConsultationMode}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">Availability</p>
                <p className="mt-1">{doctor.available ? doctor.availabilityLabel : doctor.nextAvailable}</p>
              </div>
            </div>
          </div>
        </button>

        <div className="flex shrink-0 flex-col gap-3 lg:w-56">
          <button
            type="button"
            onClick={onContinue}
            className="rounded-2xl bg-teal-600 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-teal-700"
          >
            Continue Consultation
          </button>
          <p className="text-sm text-slate-500">
            {doctor.available ? 'Continue instantly or schedule a follow-up.' : 'Doctor not available right now. Schedule a follow-up instead.'}
          </p>
        </div>
      </div>
    </div>
  );
}
