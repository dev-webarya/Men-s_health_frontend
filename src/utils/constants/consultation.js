/**
 * Shared consultation constants used across patient and doctor panels.
 * PRD Sections 9, 14, 15.
 */

// PRD Section 9 — concern categories
export const CONCERN_CATEGORIES = [
  'Erectile Dysfunction',
  'Premature Ejaculation',
  'Low Libido',
  'Fertility',
  'STI Concerns',
  'Urinary Issues (BPH)',
  'Genital Skin Issues',
  'Prostate Concerns',
  'Hormone Concerns',
  'Performance Anxiety',
  'General Sexual Wellness',
  'Other',
];

// Consultation type badge colours
export const TYPE_COLORS = {
  Message: 'bg-blue-100 text-blue-700',
  Chat:    'bg-emerald-100 text-emerald-700',
  Audio:   'bg-orange-100 text-orange-700',
  Video:   'bg-purple-100 text-purple-700',
  Clinic:  'bg-rose-100 text-rose-700',
};

// PRD Section 15 — consultation request status enum
export const CONSULTATION_STATUS = {
  created:           { label: 'Created',          cls: 'bg-slate-100 text-slate-600' },
  awaiting_payment:  { label: 'Awaiting Payment', cls: 'bg-yellow-100 text-yellow-700' },
  matching_provider: { label: 'Matching Doctor',  cls: 'bg-orange-100 text-orange-600' },
  provider_assigned: { label: 'Doctor Assigned',  cls: 'bg-blue-100 text-blue-700' },
  scheduled:         { label: 'Scheduled',        cls: 'bg-indigo-100 text-indigo-700' },
  in_waiting_room:   { label: 'Waiting Room',     cls: 'bg-teal-100 text-teal-700' },
  active:            { label: 'In Progress',      cls: 'bg-emerald-100 text-emerald-700' },
  completed:         { label: 'Completed',        cls: 'bg-slate-100 text-slate-500' },
  cancelled:         { label: 'Cancelled',        cls: 'bg-red-100 text-red-500' },
  expired:           { label: 'Expired',          cls: 'bg-gray-100 text-gray-500' },
};

// PRD Section 15 — message thread status enum
export const THREAD_STATUS = {
  open:                    { label: 'Open',            cls: 'bg-teal-100 text-teal-700' },
  awaiting_provider_reply: { label: 'Needs Your Reply', cls: 'bg-red-100 text-red-700' },
  awaiting_patient_reply:  { label: 'Awaiting Patient', cls: 'bg-yellow-100 text-yellow-700' },
  closed:                  { label: 'Closed',          cls: 'bg-slate-100 text-slate-500' },
};
