export const CONSULTATION_MODE_META = {
  Video: {
    path: '/video',
    badge: 'Camera Optional',
    accent: 'from-purple-600 to-violet-600',
    tone: 'bg-purple-100 text-purple-700',
    softTone: 'bg-purple-50 text-purple-700 border-purple-100',
    description: 'Private video consult with face hidden by default.',
    eta: 'Instant or scheduled',
  },
  Audio: {
    path: '/audio',
    badge: 'Voice Only',
    accent: 'from-orange-500 to-amber-500',
    tone: 'bg-orange-100 text-orange-700',
    softTone: 'bg-orange-50 text-orange-700 border-orange-100',
    description: 'Speak directly with a specialist without turning on video.',
    eta: 'Fast and discreet',
  },
  Chat: {
    path: '/chat',
    badge: 'Real-Time',
    accent: 'from-emerald-600 to-teal-600',
    tone: 'bg-emerald-100 text-emerald-700',
    softTone: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    description: 'Live text consultation with a verified doctor.',
    eta: 'Instant or scheduled',
  },
  Message: {
    path: '/message',
    badge: 'Most Private',
    accent: 'from-sky-600 to-cyan-600',
    tone: 'bg-blue-100 text-blue-700',
    softTone: 'bg-blue-50 text-blue-700 border-blue-100',
    description: 'Asynchronous secure messaging with written guidance and attachments.',
    eta: 'Replies in 2-4 hrs',
  },
};

export function getConsultationMeta(type) {
  return CONSULTATION_MODE_META[type] || {
    path: '/consultation/selection',
    badge: 'Consult',
    accent: 'from-slate-700 to-slate-800',
    tone: 'bg-slate-100 text-slate-700',
    softTone: 'bg-slate-50 text-slate-700 border-slate-100',
    description: 'Consultation support.',
    eta: 'Available',
  };
}

export const QUICK_ACTIONS = [
  {
    id: 'video',
    type: 'Video',
    label: 'Video Consult',
    description: 'Face-hidden consultation with a verified doctor.',
    path: '/video',
    badge: 'Free Access',
    price: 'Free',
  },
  {
    id: 'audio',
    type: 'Audio',
    label: 'Audio Consult',
    description: 'Voice-only consult when you want maximum privacy.',
    path: '/audio',
    badge: 'Free Access',
    price: 'Free',
  },
  {
    id: 'chat',
    type: 'Chat',
    label: 'Chat Consult',
    description: 'Real-time text consultation with a doctor.',
    path: '/chat',
    badge: 'Free Access',
    price: 'Free',
  },
  {
    id: 'message',
    type: 'Message',
    label: 'Message',
    description: 'Write once, attach reports, and get a written doctor reply.',
    path: '/message',
    badge: 'Free Access',
    price: 'Free',
  },
];

export const CARE_FOCUS_AREAS = [
  {
    id: 'privacy',
    title: 'Privacy-First Care',
    description: 'Alias mode, neutral notifications, and face-hidden video defaults stay active across your panel.',
    stat: 'Alias mode ON',
  },
  {
    id: 'specialists',
    title: 'Verified Specialists',
    description: 'Track consultations across sexual health, urology, andrology, hair, skin, and mental wellness.',
    stat: '12 specialties',
  },
  {
    id: 'followup',
    title: 'Ongoing Follow-Up',
    description: 'Prescriptions, reports, reminders, and previous transcripts are stored in one dashboard.',
    stat: 'All records synced',
  },
];

export const CARE_PILLARS = [
  {
    id: 'sexual-health',
    title: 'Sexual Health',
    subtitle: 'ED, PE, confidence, and libido support',
    action: '/message',
  },
  {
    id: 'urology',
    title: 'Urology',
    subtitle: 'Urinary comfort, prostate, and bladder guidance',
    action: '/audio',
  },
  {
    id: 'hormones',
    title: 'Fitness & Hormones',
    subtitle: 'Energy, testosterone, recovery, and nutrition',
    action: '/video',
  },
  {
    id: 'hair-skin',
    title: 'Hair & Skin',
    subtitle: 'Hair-loss, scalp, acne, and fungal concerns',
    action: '/message',
  },
];

export const PATIENT_DOCTOR_DIRECTORY = {
  '1': {
    id: '1',
    name: 'Dr. Rajiv Sharma',
    specialty: "Men's Health & Sexual Wellness",
    available: true,
    availabilityLabel: 'Available now',
    nextAvailable: 'Today, 06:30 PM',
  },
  '2': {
    id: '2',
    name: 'Dr. Ravi Mehta',
    specialty: 'Andrology & Sexual Medicine',
    available: false,
    availabilityLabel: 'Doctor not available right now',
    nextAvailable: 'Tomorrow, 10:30 AM',
  },
  '3': {
    id: '3',
    name: 'Dr. Priya Singh',
    specialty: 'Urology',
    available: true,
    availabilityLabel: 'Replies within 20 minutes',
    nextAvailable: 'Today, 04:30 PM',
  },
};

export const PATIENT_APPOINTMENTS = [
  {
    id: 1,
    type: 'Video',
    doctor: 'Dr. Rajiv Sharma',
    doctorId: 1,
    specialty: "Men's Health & Sexual Wellness",
    concern: 'Performance confidence review',
    summary: 'Follow-up review after a recent improvement plan and lab discussion.',
    date: 'Apr 25, 2026',
    time: '03:00 PM',
    status: 'upcoming',
    amount: 0,
    privacyMode: 'Alias',
    notificationLabel: 'Consultation reminder',
    scheduleType: 'Scheduled',
    prepNote: 'Keep your hormone panel and symptom notes ready before the call.',
    nextStep: 'Join the video room 10 minutes early with your camera hidden if preferred.',
  },
  {
    id: 2,
    type: 'Audio',
    doctor: 'Dr. Ravi Mehta',
    doctorId: 2,
    specialty: 'Andrology & Sexual Medicine',
    concern: 'Hormone panel discussion',
    summary: 'Reviewing morning lab results, sleep quality, and energy levels.',
    date: 'Apr 27, 2026',
    time: '07:30 PM',
    status: 'upcoming',
    amount: 0,
    privacyMode: 'Alias',
    notificationLabel: 'Upcoming session',
    scheduleType: 'Scheduled',
    prepNote: 'Stay in a quiet place and keep your medicines list nearby.',
    nextStep: 'Doctor will call your registered number at the selected slot.',
  },
  {
    id: 3,
    type: 'Message',
    doctor: 'Dr. Priya Singh',
    doctorId: 3,
    specialty: 'Urology',
    concern: 'Urinary comfort guidance',
    summary: 'Shared symptoms and recent fluid intake pattern for written guidance.',
    date: 'Apr 20, 2026',
    time: 'Async',
    status: 'completed',
    amount: 0,
    privacyMode: 'Alias',
    notificationLabel: 'Secure message update',
    scheduleType: 'Async',
    prepNote: 'Attach urine reports if symptoms continue.',
    nextStep: 'You can continue the written thread or convert to audio/video.',
  },
  {
    id: 4,
    type: 'Chat',
    doctor: 'Dr. Rajiv Sharma',
    doctorId: 1,
    specialty: 'Sexual Health',
    concern: 'Energy and stamina consultation',
    summary: 'Live text discussion covering fatigue, sleep, and next diagnostic steps.',
    date: 'Apr 15, 2026',
    time: '05:00 PM',
    status: 'completed',
    amount: 0,
    privacyMode: 'Name',
    notificationLabel: 'Consultation summary ready',
    scheduleType: 'Instant',
    prepNote: 'Transcript and next steps are saved in chat history.',
    nextStep: 'Book a follow-up once your lab reports are uploaded.',
  },
];

const PATIENT_APPOINTMENTS_STORAGE_KEY = 'mens_health_patient_scheduled_appointments';

export function getStoredPatientAppointments() {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(PATIENT_APPOINTMENTS_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredPatientAppointments(appointments) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(PATIENT_APPOINTMENTS_STORAGE_KEY, JSON.stringify(appointments));
}

export function addStoredPatientAppointment(appointment) {
  if (!appointment?.id) return null;

  const storedAppointments = getStoredPatientAppointments();
  const nextAppointments = [
    appointment,
    ...storedAppointments.filter((item) => String(item.id) !== String(appointment.id)),
  ];

  saveStoredPatientAppointments(nextAppointments);
  return appointment;
}

export const MESSAGE_THREADS = [
  {
    id: 'thr-1001',
    doctor: 'Dr. Rajiv Sharma',
    doctorId: 1,
    specialty: "Men's Health & Sexual Wellness",
    concernCategory: 'Sexual Health (ED, PE, Low Libido)',
    subject: 'Energy and confidence concern',
    status: 'Replied',
    lastUpdated: '2026-04-22T16:45:00+05:30',
    statusTone: 'bg-emerald-100 text-emerald-700',
    notificationLabel: 'Secure message reply available',
    attachments: ['blood-panel-apr.pdf'],
    responseWindow: 'Doctor replied in 2h 35m',
    recommendedMode: 'Audio',
    messages: [
      {
        id: 'msg-1',
        sender: 'Patient',
        timestamp: '2026-04-22T14:10:00+05:30',
        content: 'I have had lower energy and confidence over the last 3 months. Sleep is fine, but stamina feels reduced.',
        status: 'Sent',
      },
      {
        id: 'msg-2',
        sender: 'Doctor',
        timestamp: '2026-04-22T16:45:00+05:30',
        content: 'Please arrange a morning testosterone panel, CBC, and vitamin D test. Continue exercise, avoid late-night alcohol, and send the reports here.',
        status: 'Replied',
      },
    ],
  },
  {
    id: 'thr-1002',
    doctor: 'Dr. Priya Singh',
    doctorId: 3,
    specialty: 'Urology',
    concernCategory: 'General Health Check',
    subject: 'Urinary comfort question',
    status: 'Awaiting Reply',
    lastUpdated: '2026-04-21T11:20:00+05:30',
    statusTone: 'bg-yellow-100 text-yellow-700',
    notificationLabel: 'Message submitted',
    attachments: [],
    responseWindow: 'Expected reply in under 4 hours',
    recommendedMode: 'Message',
    messages: [
      {
        id: 'msg-3',
        sender: 'Patient',
        timestamp: '2026-04-21T11:20:00+05:30',
        content: 'I am noticing mild urinary urgency at night. No pain or fever. Please guide next steps.',
        status: 'Awaiting Reply',
      },
    ],
  },
];

export const PRESCRIPTIONS = [
  {
    id: 1,
    concern: 'Energy support plan',
    doctor: 'Dr. Rajiv Sharma',
    date: 'Apr 22, 2026',
    status: 'Active',
    summary: 'Lifestyle changes and blood work review for fatigue and stamina.',
    consultType: 'Audio',
    followUp: 'Repeat labs before Apr 29, 2026',
    pdfName: 'energy-support-plan.pdf',
    medications: [
      { name: 'Vitamin D3', dosage: '60,000 IU weekly', duration: '6 weeks', note: 'Take after breakfast.' },
      { name: 'Ashwagandha', dosage: '300 mg nightly', duration: '8 weeks', note: 'Pause and message your doctor if palpitations begin.' },
    ],
    careNotes: [
      'Target sleep before 11 PM at least 5 nights per week.',
      'Continue strength training 3 times weekly and keep alcohol limited.',
      'Upload your repeat hormone panel before the next call.',
    ],
  },
  {
    id: 2,
    concern: 'Urinary comfort support',
    doctor: 'Dr. Priya Singh',
    date: 'Apr 16, 2026',
    status: 'Active',
    summary: 'Medication plus hydration guidance for urinary urgency and discomfort.',
    consultType: 'Message',
    followUp: 'Share symptom update in 5 days',
    pdfName: 'urology-support-plan.pdf',
    medications: [
      { name: 'Tamsulosin', dosage: '0.4 mg nightly', duration: '10 days', note: 'Take after dinner.' },
    ],
    careNotes: [
      'Reduce fluids after 8 PM and avoid caffeine late evening.',
      'Track the number of night-time bathroom visits for 3 days.',
      'Book an audio call if pain, fever, or burning increases.',
    ],
  },
  {
    id: 3,
    concern: 'Hair-loss maintenance plan',
    doctor: 'Dr. Ravi Mehta',
    date: 'Mar 28, 2026',
    status: 'Completed',
    summary: 'Maintenance course and scalp care after initial response to treatment.',
    consultType: 'Chat',
    followUp: 'Completed follow-up on Apr 18, 2026',
    pdfName: 'hair-maintenance-plan.pdf',
    medications: [
      { name: 'Minoxidil 5%', dosage: '1 ml twice daily', duration: '3 months', note: 'Apply only to the scalp.' },
      { name: 'Finasteride', dosage: '1 mg daily', duration: '3 months', note: 'Stop and report any new side effects.' },
    ],
    careNotes: [
      'Use a gentle shampoo and avoid aggressive heat styling.',
      'Take progress photos every 4 weeks in similar lighting.',
    ],
  },
];

export const REPORTS = [
  {
    id: 1,
    name: 'Morning Hormone Panel',
    doctor: 'Dr. Rajiv Sharma',
    date: 'Apr 22, 2026',
    type: 'Lab Report',
    size: '1.8 MB',
    sensitivity: 'Sensitive',
    preview: 'Total testosterone slightly below expected range with low vitamin D. CBC otherwise stable.',
    relatedConcern: 'Energy and stamina consultation',
    sharedWith: 'Dr. Rajiv Sharma',
    visibility: 'Restricted to your assigned doctor',
    tags: ['Hormones', 'Vitamin D', 'CBC'],
  },
  {
    id: 2,
    name: 'Consultation Summary - Live Chat',
    doctor: 'Dr. Rajiv Sharma',
    date: 'Apr 15, 2026',
    type: 'Consultation',
    size: '0.6 MB',
    sensitivity: 'Normal',
    preview: 'Clinical summary outlining fatigue history, sleep concerns, and next diagnostic steps.',
    relatedConcern: 'Energy and stamina consultation',
    sharedWith: 'Only you',
    visibility: 'Stored in dashboard only',
    tags: ['Summary', 'Follow-up'],
  },
  {
    id: 3,
    name: 'Prescription - Urology Support',
    doctor: 'Dr. Priya Singh',
    date: 'Apr 16, 2026',
    type: 'Prescription',
    size: '0.4 MB',
    sensitivity: 'Sensitive',
    preview: 'Prescription with medication timing, hydration guidance, and alarm symptoms.',
    relatedConcern: 'Urinary comfort guidance',
    sharedWith: 'Dr. Priya Singh',
    visibility: 'Restricted to your care team',
    tags: ['Prescription', 'Urology'],
  },
];

export const FOLLOW_UP_REMINDERS = [
  {
    id: 1,
    title: 'Repeat hormone panel',
    doctor: 'Dr. Rajiv Sharma',
    dueDate: 'Apr 29, 2026',
    status: 'Pending',
    source: 'Doctor recommendation',
    type: 'Audio',
    priority: 'High',
    note: 'Complete blood panel before the next discussion so treatment can be adjusted accurately.',
  },
  {
    id: 2,
    title: 'Check hydration and symptom log',
    doctor: 'System',
    dueDate: 'Apr 26, 2026',
    status: 'Pending',
    source: 'System rule',
    type: 'Message',
    priority: 'Medium',
    note: 'A neutral reminder was scheduled 3 days after your last secure message.',
  },
  {
    id: 3,
    title: 'Review treatment progress',
    doctor: 'Dr. Ravi Mehta',
    dueDate: 'Apr 18, 2026',
    status: 'Completed',
    source: 'Doctor recommendation',
    type: 'Video',
    priority: 'Completed',
    note: 'Hair treatment progress review completed and plan is now in maintenance mode.',
  },
];

export const PROFILE_DEFAULTS = {
  name: 'Rahul Sharma',
  alias: 'User4829',
  email: 'rahul@example.com',
  phone: '9876543210',
  dob: '1994-03-15',
  city: 'Mumbai',
  language: 'Hindi',
  useAlias: true,
  neutralNotifications: true,
  faceHidden: true,
  preferredMode: 'Chat',
  consultationFocus: 'Energy, hormones, and sexual wellness',
  recentGoal: 'Improve energy and confidence over the next 8 weeks',
};

export const PRIVACY_DEFAULTS = {
  aliasMode: true,
  neutralNotifications: true,
  faceHidden: true,
  reportSharingApproval: true,
  followUpDigest: true,
};

const THREAD_STORAGE_KEY = 'mens_health_patient_threads';

export function getStoredThreads() {
  if (typeof window === 'undefined') return MESSAGE_THREADS;
  try {
    const raw = window.localStorage.getItem(THREAD_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(THREAD_STORAGE_KEY, JSON.stringify(MESSAGE_THREADS));
      return MESSAGE_THREADS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : MESSAGE_THREADS;
  } catch {
    return MESSAGE_THREADS;
  }
}

export function saveStoredThreads(threads) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(THREAD_STORAGE_KEY, JSON.stringify(threads));
}

export function createMessageThread({
  doctor,
  concernCategory,
  subject,
  message,
  attachments = [],
}) {
  const threads = getStoredThreads();
  const now = new Date().toISOString();
  const threadId = `thr-${Date.now()}`;
  const newThread = {
    id: threadId,
    doctor: doctor.name,
    doctorId: doctor.id,
    specialty: doctor.specialty,
    concernCategory,
    subject: subject?.trim() || concernCategory,
    status: 'Awaiting Reply',
    lastUpdated: now,
    statusTone: 'bg-yellow-100 text-yellow-700',
    notificationLabel: 'Secure message submitted',
    responseWindow: 'Expected reply in under 4 hours',
    recommendedMode: 'Message',
    attachments: attachments.map((file) => (typeof file === 'string' ? file : file.name)),
    messages: [
      {
        id: `msg-${Date.now()}`,
        sender: 'Patient',
        timestamp: now,
        content: message,
        status: 'Awaiting Reply',
      },
    ],
  };

  const nextThreads = [newThread, ...threads];
  saveStoredThreads(nextThreads);
  return newThread;
}

export function appendThreadMessage(threadId, content, attachments = []) {
  const threads = getStoredThreads();
  const now = new Date().toISOString();
  const nextThreads = threads.map((thread) => {
    if (thread.id !== threadId) return thread;
    return {
      ...thread,
      status: 'Awaiting Reply',
      statusTone: 'bg-yellow-100 text-yellow-700',
      notificationLabel: 'Follow-up message sent',
      responseWindow: 'Doctor will reply in the active secure thread',
      lastUpdated: now,
      attachments: [
        ...(thread.attachments || []),
        ...attachments.map((file) => (typeof file === 'string' ? file : file.name)),
      ],
      messages: [
        ...thread.messages,
        {
          id: `msg-${Date.now()}`,
          sender: 'Patient',
          timestamp: now,
          content,
          status: 'Awaiting Reply',
        },
      ],
    };
  });
  saveStoredThreads(nextThreads);
  return nextThreads.find((thread) => thread.id === threadId) || null;
}
