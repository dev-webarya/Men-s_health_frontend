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
  canContinue = false,
  paymentError = '',
  isPaymentProcessing = false,
  onUnlockConsultation,
}) {
  if (!doctor) return null;

  const timingLabel = consultationType === 'scheduled'
    ? `${selectedDate || 'Select date'}${selectedTime ? ` | ${selectedTime}` : ''}`
    : 'Consult now';
  const isScheduled = consultationType === 'scheduled';

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">Confirm consultation</h3>
          <p className="mt-1 text-sm text-slate-600">
            {doctor.name} | {formatModeLabel(consultationMode)} | {timingLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={onUnlockConsultation}
          disabled={!canContinue || accessStatus === 'ready' || isPaymentProcessing}
          className="rounded-2xl bg-teal-600 px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isPaymentProcessing
            ? 'Opening Razorpay...'
            : accessStatus === 'ready'
            ? isScheduled
              ? 'Appointment Scheduled'
              : 'Ready in Appointments'
            : isScheduled
              ? 'Pay & Schedule'
              : 'Pay & Start'}
        </button>
      </div>

      {paymentError && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {paymentError}
        </p>
      )}

    </div>
  );
}
