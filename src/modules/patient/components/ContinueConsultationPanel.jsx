import React from 'react';
import {
  CONSULTATION_TIME_SLOTS,
  getConsultationMaxDate,
  getConsultationMinDate,
} from '../../../utils/consultationTiming';
import PaymentSection from './PaymentSection';

const MODE_OPTIONS = [
  {
    id: 'video',
    label: 'Video Consult',
  },
  {
    id: 'audio',
    label: 'Audio Consult',
  },
  {
    id: 'chat',
    label: 'Chat Consult',
  },
  {
    id: 'message',
    label: 'Message',
  },
];

const TIMING_OPTIONS = [
  {
    id: 'instant',
    label: 'Consult Now',
  },
  {
    id: 'scheduled',
    label: 'Schedule for Later',
  },
];

export default function ContinueConsultationPanel({
  doctor,
  isOpen = false,
  consultationMode,
  consultationType,
  selectedDate,
  selectedTime,
  accessStatus,
  canContinue,
  paymentError,
  isPaymentProcessing,
  onClose,
  onModeChange,
  onTypeChange,
  onDateChange,
  onTimeChange,
  onUnlockConsultation,
}) {
  if (!doctor) return null;

  const isScheduled = consultationType === 'scheduled';

  return (
    <div
      className={`transition-all duration-300 ease-out ${
        isOpen ? 'mt-5 opacity-100' : 'mt-0 opacity-0 hidden'
      }`}
      aria-hidden={!isOpen}
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {/* Doctor Header */}
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">Same Doctor</p>
            <h3 className="mt-1 text-xl font-bold text-slate-900">{doctor.name}</h3>
            <p className="mt-1 text-sm text-slate-600">
              {doctor.specialty} | Last visit: {doctor.lastConsultationDate}
            </p>
          </div>

          <div>
            <span className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
              doctor.available ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}>
              {doctor.available ? 'Available' : 'Not Available'}
            </span>
          </div>
        </div>

        {/* Doctor Not Available Notice */}
        {!doctor.available && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            Doctor is not available right now. Please schedule for {doctor.nextAvailable}.
          </div>
        )}

        {/* Simple Form Layout */}
        <div className="mt-5 space-y-5">
          {/* Mode Selection */}
          <div>
            <h4 className="mb-2 text-sm font-bold text-slate-900">Consultation mode</h4>
            <div className="grid gap-2 sm:grid-cols-4">
              {MODE_OPTIONS.map((option) => {
                const isSelected = consultationMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onModeChange?.(option.id)}
                    className={`rounded-lg border px-3 py-2.5 text-center text-sm font-semibold transition-all ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50 text-teal-800'
                        : 'border-slate-200 bg-white hover:border-teal-300'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Timing Selection */}
          <div>
            <h4 className="mb-2 text-sm font-bold text-slate-900">Timing</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {TIMING_OPTIONS.map((option) => {
                const disabled = option.id === 'instant' && !doctor.available;
                const isSelected = consultationType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => !disabled && onTypeChange?.(option.id)}
                    className={`rounded-lg border px-3 py-2.5 text-center text-sm font-semibold transition-all ${
                      disabled
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                        : isSelected
                          ? 'border-teal-500 bg-teal-50 text-teal-800'
                          : 'border-slate-200 bg-white hover:border-teal-300'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {/* Date & Time Selection */}
            {isScheduled && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-sm font-semibold text-slate-700">Select date</span>
                  <input
                    type="date"
                    value={selectedDate}
                    min={getConsultationMinDate()}
                    max={getConsultationMaxDate()}
                    onChange={(event) => onDateChange?.(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-semibold text-slate-700">Select time slot</span>
                  <select
                    value={selectedTime}
                    onChange={(event) => onTimeChange?.(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
                  >
                    <option value="">Choose a time slot</option>
                    {CONSULTATION_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>

          {/* Payment & Confirmation */}
          <PaymentSection
            doctor={doctor}
            consultationMode={consultationMode}
            consultationType={consultationType}
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            accessStatus={accessStatus}
            canContinue={canContinue}
            paymentError={paymentError}
            isPaymentProcessing={isPaymentProcessing}
            onUnlockConsultation={onUnlockConsultation}
          />

          {/* Consultation Actions */}
          {accessStatus === 'ready' && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
                {consultationType === 'scheduled' ? 'Successfully Scheduled' : 'Payment Successful'}
              </p>
              <h3 className="mt-2 text-2xl font-bold text-slate-900">{doctor.name}</h3>
              <p className="mt-2 text-base text-slate-700">
                {consultationType === 'scheduled'
                  ? `Your ${consultationMode} follow-up is booked for ${selectedDate} at ${selectedTime}. It has been added to Appointments.`
                  : `Your ${consultationMode} follow-up is ready. You can see it in Appointments and click Join Now.`}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
