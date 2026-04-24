import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import {
  CONSULTATION_TIME_SLOTS,
  getConsultationMaxDate,
  getConsultationMinDate,
} from '../../utils/consultationTiming';

const TIMING_OPTIONS = [
  {
    value: 'instant',
    label: 'Consult Now',
    description: 'Connect immediately with an available doctor',
  },
  {
    value: 'scheduled',
    label: 'Schedule for Later',
    description: 'Book a consultation at your preferred date and time',
  },
];

export default function ConsultationTimingSelector({
  value = 'instant',
  onChange,
  selectedDate = '',
  onDateChange,
  selectedTime = '',
  onTimeChange,
  errors = {},
  timeSlots = CONSULTATION_TIME_SLOTS,
  minDate = getConsultationMinDate(),
  maxDate = getConsultationMaxDate(),
}) {
  const isScheduled = value === 'scheduled';

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">
          When would you like to consult? <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {TIMING_OPTIONS.map((option) => {
            const isSelected = value === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange?.(option.value)}
                className={`rounded-2xl border-2 p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#00b8a7] bg-[#00b8a7]/10 shadow-sm'
                    : 'border-gray-200 bg-white hover:border-[#00b8a7]/40 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      isSelected ? 'border-[#00b8a7]' : 'border-gray-300'
                    }`}
                    aria-hidden="true"
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        isSelected ? 'bg-[#00b8a7]' : 'bg-transparent'
                      }`}
                    />
                  </span>
                  <div>
                    <p className={`font-semibold ${isSelected ? 'text-[#00b8a7]' : 'text-gray-900'}`}>
                      {option.label}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">{option.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`grid overflow-hidden transition-all duration-300 ${
          isScheduled ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
        aria-hidden={!isScheduled}
      >
        <div className="overflow-hidden">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-teal-100 bg-teal-50/70 p-4 md:grid-cols-2">
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Calendar className="h-4 w-4 text-[#00b8a7]" />
                Select Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={selectedDate}
                min={minDate}
                max={maxDate}
                onChange={(event) => onDateChange?.(event.target.value)}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#00b8a7] ${
                  errors.scheduleDate ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.scheduleDate && (
                <p className="mt-1 text-xs text-red-500">{errors.scheduleDate}</p>
              )}
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Clock className="h-4 w-4 text-[#00b8a7]" />
                Select Time Slot <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedTime}
                onChange={(event) => onTimeChange?.(event.target.value)}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#00b8a7] ${
                  errors.scheduleTime ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Choose a time slot</option>
                {timeSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              {errors.scheduleTime && (
                <p className="mt-1 text-xs text-red-500">{errors.scheduleTime}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
