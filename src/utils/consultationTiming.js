export const CONSULTATION_TIME_SLOTS = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
  '05:00 PM',
  '05:30 PM',
  '06:00 PM',
  '06:30 PM',
  '07:00 PM',
  '07:30 PM',
];

const toDateInputValue = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().split('T')[0];
};

export function getConsultationMinDate(baseDate = new Date()) {
  return toDateInputValue(baseDate);
}

export function getConsultationMaxDate(daysAhead = 30, baseDate = new Date()) {
  const maxDate = new Date(baseDate);
  maxDate.setDate(maxDate.getDate() + daysAhead);
  return toDateInputValue(maxDate);
}

export function buildConsultationRequestPayload({
  consultationType = 'instant',
  phone = '',
  email = '',
  date = '',
  time = '',
} = {}) {
  const payload = {
    type: consultationType === 'scheduled' ? 'scheduled' : 'instant',
    phone: String(phone || '').trim(),
    email: String(email || '').trim(),
  };

  if (payload.type === 'scheduled') {
    payload.date = date;
    payload.time = time;
  }

  return payload;
}
