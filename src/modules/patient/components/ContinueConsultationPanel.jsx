import React from 'react';
import {
  CONSULTATION_TIME_SLOTS,
  getConsultationMaxDate,
  getConsultationMinDate,
} from '../../../utils/consultationTiming';
import ConsultationActions from './ConsultationActions';
import PaymentSection from './PaymentSection';

const MODE_OPTIONS = [
  {
    id: 'video',
    label: 'Video',
    description: 'Face-hidden follow-up with your same doctor.',
  },
  {
    id: 'audio',
    label: 'Audio',
    description: 'Voice-only continuation for a quick private follow-up.',
  },
  {
    id: 'chat',
    label: 'Chat',
    description: 'Live text follow-up inside the patient panel.',
  },
];

const TIMING_OPTIONS = [
  {
    id: 'instant',
    label: 'Consult Now',
    description: 'Start the follow-up right away from the dashboard.',
  },
  {
    id: 'scheduled',
    label: 'Schedule for Later',
    description: 'Book a preferred date and time without leaving the dashboard.',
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
  preparedPayload,
  canContinue,
  consultationActive,
  activeAction,
  chatMessages,
  messageEntries,
  isDoctorTyping,
  onClose,
  onModeChange,
  onTypeChange,
  onDateChange,
  onTimeChange,
  onUnlockConsultation,
  onActionChange,
  onStartAction,
  onEndAction,
  onSendChatMessage,
  onSendDoctorMessage,
}) {
  if (!doctor) return null;

  const isScheduled = consultationType === 'scheduled';

  return (
    <div
      className={`grid transition-all duration-300 ease-out ${
        isOpen ? 'mt-5 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
      }`}
      aria-hidden={!isOpen}
    >
      <div className="overflow-hidden">
        <div className="rounded-[32px] border border-slate-200 bg-slate-50 p-3 shadow-inner">
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Continue with Your Doctor</p>
                <h3 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">{doctor.name}</h3>
                <p className="mt-2 text-sm sm:text-base text-slate-600">
                  {doctor.specialty} | Last consultation on {doctor.lastConsultationDate}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                  {doctor.lastConsultationMode}
                </span>
                <span className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                  doctor.available ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}>
                  {doctor.available ? doctor.availabilityLabel : doctor.nextAvailable}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-base font-semibold text-slate-700 transition-colors hover:border-teal-200"
                >
                  Collapse
                </button>
              </div>
            </div>

            {!doctor.available && (
              <div className="mt-6 rounded-[24px] border border-amber-200 bg-amber-50 p-5">
                <p className="text-base sm:text-lg font-semibold text-slate-900">Doctor not available right now</p>
                <p className="mt-2 text-sm sm:text-base text-slate-600">
                  You can still schedule the follow-up with the same doctor for {doctor.nextAvailable}.
                </p>
              </div>
            )}

            <div className="mt-6 space-y-6">
              <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Step 1</p>
                <h4 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">Choose consultation mode</h4>
                <div className="mt-5 grid gap-3 sm:gap-4 lg:grid-cols-3">
                  {MODE_OPTIONS.map((option) => {
                    const isSelected = consultationMode === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => onModeChange?.(option.id)}
                        className={`rounded-[24px] border p-5 text-left transition-all ${
                          isSelected
                            ? 'border-teal-300 bg-teal-50 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-teal-200'
                        }`}
                      >
                        <p className="text-xl font-bold text-slate-900">{option.label}</p>
                        <p className="mt-3 text-base text-slate-600">{option.description}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Step 2</p>
                <h4 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">Choose timing</h4>
                <div className="mt-5 grid gap-3 sm:gap-4 lg:grid-cols-2">
                  {TIMING_OPTIONS.map((option) => {
                    const disabled = option.id === 'instant' && !doctor.available;
                    const isSelected = consultationType === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => !disabled && onTypeChange?.(option.id)}
                        className={`rounded-[24px] border p-5 text-left transition-all ${
                          disabled
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                            : isSelected
                              ? 'border-teal-300 bg-teal-50 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-teal-200'
                        }`}
                      >
                        <p className="text-lg sm:text-xl font-bold text-slate-900">{option.label}</p>
                        <p className="mt-2 sm:mt-3 text-sm sm:text-base text-slate-600">{option.description}</p>
                      </button>
                    );
                  })}
                </div>

                <div
                  className={`grid overflow-hidden transition-all duration-300 ${
                    isScheduled ? 'mt-5 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="grid gap-3 sm:gap-4 rounded-[24px] border border-slate-200 bg-slate-50 p-4 sm:p-5 md:grid-cols-2">
                      <label className="space-y-1.5 sm:space-y-2">
                        <span className="text-sm sm:text-base font-semibold text-slate-700">Select date</span>
                        <input
                          type="date"
                          value={selectedDate}
                          min={getConsultationMinDate()}
                          max={getConsultationMaxDate()}
                          onChange={(event) => onDateChange?.(event.target.value)}
                          className="w-full rounded-2xl border border-slate-200 px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base outline-none focus:border-teal-500"
                        />
                      </label>
                      <label className="space-y-1.5 sm:space-y-2">
                        <span className="text-sm sm:text-base font-semibold text-slate-700">Select time slot</span>
                        <select
                          value={selectedTime}
                          onChange={(event) => onTimeChange?.(event.target.value)}
                          className="w-full rounded-2xl border border-slate-200 px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base outline-none focus:border-teal-500"
                        >
                          <option value="">Choose a time slot</option>
                          {CONSULTATION_TIME_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>{slot}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                </div>
              </section>

              <PaymentSection
                doctor={doctor}
                consultationMode={consultationMode}
                consultationType={consultationType}
                selectedDate={selectedDate}
                selectedTime={selectedTime}
                accessStatus={accessStatus}
                preparedPayload={preparedPayload}
                canContinue={canContinue}
                onUnlockConsultation={onUnlockConsultation}
              />

              {accessStatus === 'ready' && (
                <ConsultationActions
                  key={`${doctor.id}-${activeAction}-${consultationMode}-${accessStatus}`}
                  doctor={doctor}
                  selectedMode={consultationMode}
                  consultationType={consultationType}
                  selectedDate={selectedDate}
                  selectedTime={selectedTime}
                  accessStatus={accessStatus}
                  activeAction={activeAction}
                  consultationActive={consultationActive}
                  chatMessages={chatMessages}
                  messageEntries={messageEntries}
                  isDoctorTyping={isDoctorTyping}
                  onActionChange={onActionChange}
                  onStartAction={onStartAction}
                  onEndAction={onEndAction}
                  onSendChatMessage={onSendChatMessage}
                  onSendDoctorMessage={onSendDoctorMessage}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
