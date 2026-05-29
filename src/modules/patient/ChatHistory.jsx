import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircleMore, ReceiptText, Stethoscope } from 'lucide-react';
import ConsultationRatingAction from '../../components/common/ConsultationRatingAction';
import ChatConsultRoom from '../../components/consultation/ChatConsultRoom';
import { patientApi } from '../../apis/backendEndpoints';
import { PROFILE_DEFAULTS } from './patientPanelData';
import { useConsultationRatings } from '../../context/ConsultationRatingContext';
import { buildChatHistoryConsultation } from '../../utils/consultationRatings';

const CHATS = [
  {
    id: 1,
    doctor: 'Dr. Rajiv Sharma',
    specialty: 'Sexual Health',
    date: 'Apr 6, 2026',
    status: 'Active',
    summary: 'Discussed lower energy, sleep quality, and lab recommendations.',
    takeaways: ['Morning hormone panel', 'Improve sleep timing', 'Review in 2 weeks'],
    messages: [
      { sender: 'doctor', text: "Hello! I've reviewed your case. How can I help you?" },
      { sender: 'patient', text: 'Energy levels have been very low for the past month.' },
      { sender: 'doctor', text: 'This could be related to testosterone levels. When did this start?' },
      { sender: 'patient', text: 'About 3 months ago. Also having trouble sleeping.' },
      { sender: 'doctor', text: 'Sleep and testosterone are closely linked. I would recommend getting a blood panel done.' },
      { sender: 'patient', text: 'Okay, which tests should I get specifically?' },
      { sender: 'doctor', text: 'Total testosterone, free testosterone, LH, FSH, thyroid panel, and CBC with Vitamin D. That should give us a full picture.' },
    ],
  },
  {
    id: 2,
    doctor: 'Dr. Priya Singh',
    specialty: 'Urology',
    date: 'Mar 28, 2026',
    status: 'Completed',
    summary: 'Reviewed urinary urgency and discussed first-line monitoring steps.',
    takeaways: ['Reduce late fluids', 'Check PSA and urine flow', 'Monitor nocturia'],
    messages: [
      { sender: 'patient', text: 'Hello Doctor, I have some urological concerns.' },
      { sender: 'doctor', text: 'Of course, please describe your symptoms.' },
      { sender: 'patient', text: 'Frequent urination at night, about 3-4 times. Started 2 months ago.' },
      { sender: 'doctor', text: "That sounds like nocturia. At your age it could be benign. I'll need a urine flow test and PSA level." },
      { sender: 'patient', text: 'Is it serious?' },
      { sender: 'doctor', text: 'Most likely not. We will monitor it. Start by reducing fluids after 7 PM and avoid caffeine in the evenings.' },
    ],
  },
  {
    id: 3,
    doctor: 'Dr. Ravi Mehta',
    specialty: "Men's Health",
    date: 'Mar 15, 2026',
    status: 'Completed',
    summary: 'Hair-loss consult covering family history and long-term maintenance.',
    takeaways: ['Minoxidil + Finasteride', 'Track monthly photos', 'Review side effects'],
    messages: [
      { sender: 'patient', text: 'Doctor, I have been experiencing hair thinning on the crown for past 6 months.' },
      { sender: 'doctor', text: 'This is a very common concern. Is there a family history of hair loss?' },
      { sender: 'patient', text: 'Yes, my father had similar pattern.' },
      { sender: 'doctor', text: 'That suggests androgenetic alopecia (male pattern baldness). We have effective treatments.' },
      { sender: 'patient', text: 'What are my options?' },
      { sender: 'doctor', text: 'Topical Minoxidil 5% is first line. Combined with Finasteride 1mg orally, it shows 80-90% success in halting further loss and regrowing hair.' },
      { sender: 'patient', text: 'Any side effects?' },
      { sender: 'doctor', text: 'Finasteride can rarely cause libido changes in <2% of patients. Minoxidil is generally well tolerated. Start with 3 months and we will reassess.' },
    ],
  },
];

function normalizeHistoryItem(item) {
  return {
    id: item.id,
    source: item.source || 'live_chat',
    mode: item.mode || 'Chat',
    doctorId: item.doctorId,
    doctor: item.doctor || item.doctor_name || item.doctorName || 'Assigned Doctor',
    specialty: item.specialty || "Men's Health",
    date: item.date || (item.updated_at ? new Date(item.updated_at).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }) : 'Recent'),
    status: item.status || 'Completed',
    summary: item.summary || 'Transcript saved for follow-up.',
    takeaways: Array.isArray(item.takeaways) ? item.takeaways : [],
    messages: Array.isArray(item.messages)
      ? item.messages.map((message) => ({
        id: message.id,
        sender: String(message.sender || '').toLowerCase() === 'doctor' ? 'doctor' : 'patient',
        text: message.text || message.content || '',
        timestamp: message.timestamp,
        status: message.status,
        attachmentName: message.attachment_name,
        attachmentUrl: message.attachment_url,
      }))
      : [],
  };
}

function isLiveChatHistoryItem(item) {
  const source = String(item?.source || '').toLowerCase();
  const mode = String(item?.mode || item?.type || '').toLowerCase();
  return source === 'live_chat' || mode === 'chat';
}

function canJoinLiveChat(chat) {
  const status = String(chat?.status || '').toLowerCase();
  return ['active', 'ongoing', 'in_progress', 'provider_assigned', 'assigned', 'scheduled', 'upcoming'].includes(status);
}

function buildLiveChatPayload(chat) {
  return {
    consultationId: `chat-history-${chat.id}`,
    doctor: {
      id: chat.doctorId,
      name: chat.doctor,
      specialty: chat.specialty,
      verified: true,
      status: 'Available',
    },
    intakeData: {
      fullName: PROFILE_DEFAULTS.name,
      aliasName: PROFILE_DEFAULTS.alias,
      concernCategory: chat.specialty,
      issueTitle: chat.summary,
      description: chat.summary,
      duration: 'Live chat',
      severity: 'Medium',
      language: PROFILE_DEFAULTS.language,
      files: [],
    },
    paymentData: {
      status: 'success',
      amount: 0,
      paymentId: `chat-history-${chat.id}`,
    },
  };
}

function InitialAvatar({ name }) {
  const initials = name.split(' ').map((word) => word[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs sm:text-sm font-bold text-teal-700">
      {initials}
    </div>
  );
}

export default function PatientChatHistory() {
  const navigate = useNavigate();
  const [chats, setChats] = useState(CHATS);
  const [selected, setSelected] = useState(CHATS[0]?.id || null);
  const [activeChatRoom, setActiveChatRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const chat = chats.find((item) => String(item.id) === String(selected)) || chats[0] || null;
  const { syncConsultations } = useConsultationRatings();

  const stats = useMemo(
    () => {
      const completed = chats.filter((item) => String(item.status || '').toLowerCase() === 'completed').length;
      const notes = chats.reduce((total, item) => total + (item.takeaways?.length || 0), 0);
      const doctors = new Set(chats.map((item) => item.doctorId || item.doctor).filter(Boolean)).size;

      return [
        { label: 'Completed Chats', value: String(completed), icon: MessageCircleMore, tone: 'bg-white' },
        { label: 'Key Notes Saved', value: String(notes), icon: ReceiptText, tone: 'bg-white' },
        { label: 'Doctors Consulted', value: String(doctors), icon: Stethoscope, tone: 'bg-white' },
      ];
    },
    [chats]
  );

  useEffect(() => {
    let isMounted = true;

    patientApi.getChatHistory({ include_active: true })
      .then((items) => {
        if (!isMounted) return;
        const normalizedItems = Array.isArray(items)
          ? items.filter(isLiveChatHistoryItem).map(normalizeHistoryItem)
          : [];
        setChats(normalizedItems);
        setSelected((current) => (
          normalizedItems.some((item) => String(item.id) === String(current)) ? current : normalizedItems[0]?.id || null
        ));
        setLoadError('');
        syncConsultations(normalizedItems.map((item) => buildChatHistoryConsultation(item)).filter(Boolean));
      })
      .catch((error) => {
        if (!isMounted) return;
        setLoadError(error.message || 'Unable to load chat history.');
        setChats(CHATS);
        setSelected(CHATS[0]?.id || null);
        syncConsultations(CHATS.map((item) => buildChatHistoryConsultation(item)).filter(Boolean));
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [syncConsultations]);

  if (activeChatRoom) {
    return (
      <ChatConsultRoom
        consultationId={activeChatRoom.consultationId}
        doctor={activeChatRoom.doctor}
        intakeData={activeChatRoom.intakeData}
        paymentData={activeChatRoom.paymentData}
        viewerRole="patient"
        ignoreStoredCompleted
        onBack={() => setActiveChatRoom(null)}
        onBackHome={() => setActiveChatRoom(null)}
        onConsultationComplete={() => setActiveChatRoom(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Chat History</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Review past live chat consultations, summary notes, and follow-up recommendations.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((item) => (
          <div key={item.label} className={`rounded-2xl border border-slate-200 p-4 ${item.tone}`}>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
              <item.icon className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{item.label}</p>
            <p className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>

      {(loading || loadError) && (
        <div className={`rounded-2xl border px-4 py-3 text-sm font-medium shadow-sm ${
          loadError ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-white text-slate-500'
        }`}>
          {loadError || 'Loading chat history...'}
        </div>
      )}

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-5 min-h-[500px] sm:min-h-[700px]">
        <div className="lg:col-span-2 overflow-y-auto rounded-[28px] border border-slate-200 bg-white shadow-sm">
          {chats.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelected(item.id)}
              className={`w-full border-b border-slate-100 p-4 text-left transition-colors last:border-0 hover:bg-white ${
                String(selected) === String(item.id) ? 'bg-white shadow-sm ring-1 ring-inset ring-teal-200' : 'bg-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <InitialAvatar name={item.doctor} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{item.doctor}</p>
                  <p className="mt-1 text-xs text-slate-500">{item.specialty} • {item.date}</p>
                  <p className="mt-2 truncate text-xs text-slate-400">{item.summary}</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                  {item.messages.length} msgs
                </span>
              </div>
            </button>
          ))}
          {!loading && chats.length === 0 && (
            <div className="p-6 text-sm text-slate-400">No chat transcripts yet.</div>
          )}
        </div>

        <div className="lg:col-span-3 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
          {chat ? (
            <>
              <div className="border-b border-slate-100 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <InitialAvatar name={chat.doctor} />
                    <div>
                      <p className="text-base font-bold text-slate-900">{chat.doctor}</p>
                      <p className="text-sm text-slate-500">{chat.specialty} • {chat.date}</p>
                    </div>
                  </div>
                  <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {chat.status || 'Completed'}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 border-b border-slate-100 bg-white p-5 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Clinical Summary</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{chat.summary}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Key Takeaways</p>
                  <ul className="mt-2 space-y-2 text-sm text-slate-700">
                    {chat.takeaways.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="max-h-[360px] space-y-3 overflow-y-auto p-5">
                {chat.messages.map((message, index) => (
                  <div key={index} className={`flex ${message.sender === 'patient' ? 'justify-end' : 'justify-start'}`}>
                    {message.sender === 'doctor' && <InitialAvatar name={chat.doctor} />}
                    <div
                      className={`mx-2 max-w-xl rounded-[22px] px-4 py-3 text-sm leading-6 ${
                        message.sender === 'patient'
                          ? 'rounded-br-sm bg-teal-600 text-white'
                          : 'rounded-bl-sm bg-slate-100 text-slate-700'
                      }`}
                    >
                      {message.text}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 bg-white p-5">
                <p className="text-sm text-slate-500">
                  {canJoinLiveChat(chat)
                    ? 'This chat is available to join now. Your transcript stays synced while the room is active.'
                    : 'This consultation has ended. Your transcript and summary are stored here for future follow-up.'}
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex gap-3">
                    {canJoinLiveChat(chat) && (
                      <button
                        onClick={() => setActiveChatRoom(buildLiveChatPayload(chat))}
                        className="rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                      >
                        Join Live Chat
                      </button>
                    )}
                    <button
                      onClick={() => navigate('/patient/reports')}
                      className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-white"
                    >
                      View linked reports
                    </button>
                  </div>
                  <ConsultationRatingAction
                    consultationId={`chat-history-${chat.id}`}
                    buttonClassName="inline-flex items-center rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
                    alreadyRatedClassName="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-16 text-slate-400">
              <p className="text-base">Select a chat to view the transcript.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
