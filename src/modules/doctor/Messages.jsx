import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TYPE_COLORS, THREAD_STATUS } from '../../utils/constants/consultation';

const THREADS = [
  {
    id: 1,
    patient: 'User4729',
    concern: 'Erectile Dysfunction',
    status: 'awaiting_provider_reply',
    date: 'Apr 6, 2026',
    unread: true,
    messages: [
      { from: 'patient', text: 'I have been experiencing reduced performance and libido for the past 3 months. I am 32 years old and otherwise healthy. No medications. Stress at work has been high.', time: 'Apr 6, 10:00 AM' },
    ],
  },
  {
    id: 2,
    patient: 'User1234',
    concern: 'Hair Loss',
    status: 'awaiting_patient_reply',
    date: 'Apr 4, 2026',
    unread: false,
    messages: [
      { from: 'patient', text: 'Significant hair thinning at the crown. Started 6 months ago. Family history of baldness on father\'s side.', time: 'Apr 4, 9:00 AM' },
      { from: 'doctor', text: 'Based on your description, this is consistent with Androgenetic Alopecia (male pattern baldness). I recommend starting with Minoxidil 5% topical solution applied twice daily. If you don\'t see improvement in 4–6 months, we can discuss Finasteride. Please share recent blood work if available.', time: 'Apr 4, 2:00 PM' },
    ],
  },
  {
    id: 3,
    patient: 'User9932',
    concern: 'STI Concerns',
    status: 'closed',
    date: 'Mar 30, 2026',
    unread: false,
    messages: [
      { from: 'patient', text: 'Looking for anonymous consultation regarding STI screening options. Recent unprotected exposure, concerned.', time: 'Mar 30, 11:00 AM' },
      { from: 'doctor', text: 'I understand your concern. I recommend getting screened for HIV (4th gen Ag/Ab combo), Syphilis RPR, Gonorrhoea & Chlamydia (NAAT), and Hepatitis B/C. Most labs do this anonymously. Window periods apply — HIV typically 18–45 days. Please visit a NABL-accredited lab.', time: 'Mar 30, 3:00 PM' },
      { from: 'patient', text: 'Thank you for the clear guidance. I will visit the lab tomorrow.', time: 'Mar 30, 5:00 PM' },
      { from: 'doctor', text: 'Please share the results once available and we can proceed from there. Closing this thread for now — feel free to open a new one.', time: 'Mar 30, 5:30 PM' },
    ],
  },
  {
    id: 4,
    patient: 'User7891',
    concern: 'Low Testosterone',
    status: 'awaiting_provider_reply',
    date: 'Apr 6, 2026',
    unread: true,
    messages: [
      { from: 'patient', text: 'Got my blood work done as advised. Testosterone came back at 280 ng/dL. Is this a concern for my age (38)?', time: 'Apr 6, 8:30 AM' },
    ],
  },
];

const TAB_FILTERS = ['All', 'Awaiting Reply', 'My Reply Pending', 'Closed'];

export default function DoctorMessages() {
  const navigate = useNavigate();
  const [tab,       setTab]    = useState('All');
  const [selected,  setSelected] = useState(THREADS[0]);
  const [reply,     setReply]  = useState('');
  const [replies,   setReplies] = useState({});

  const filtered = THREADS.filter(t => {
    if (tab === 'All')              return true;
    if (tab === 'Awaiting Reply')   return t.status === 'awaiting_provider_reply';
    if (tab === 'My Reply Pending') return t.status === 'awaiting_patient_reply';
    if (tab === 'Closed')           return t.status === 'closed';
    return true;
  });

  const unreadCount = THREADS.filter(t => t.unread).length;

  const handleSend = () => {
    if (!reply.trim() || !selected) return;
    setReplies(p => ({
      ...p,
      [selected.id]: [...(p[selected.id] || []), { from: 'doctor', text: reply.trim(), time: 'Just now' }],
    }));
    setReply('');
  };

  const threadMessages = selected
    ? [...selected.messages, ...(replies[selected.id] || [])]
    : [];

  const ts = selected ? (THREAD_STATUS[selected.status] || { label: selected.status, cls: 'bg-slate-100 text-slate-500' }) : null;

  return (
    <div className="space-y-4">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800">Secure Messages</h1>
          <p className="text-slate-500 text-sm sm:text-base">
            {unreadCount > 0 && <span className="text-blue-600 font-semibold">{unreadCount} unread </span>}
            · {THREADS.filter(t => t.status !== 'closed').length} open threads
          </p>
        </div>
      </div>

      {/* Tab filters */}
      <div className="flex flex-wrap gap-2">
        {TAB_FILTERS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${tab === t ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-4 items-start">

        {/* Thread list */}
        <div className="lg:col-span-2 bg-white rounded-lg border border-slate-200 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-sm">No threads in this category</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map(t => {
                const s = THREAD_STATUS[t.status] || { label: t.status, cls: 'bg-slate-100 text-slate-500' };
                return (
                  <button key={t.id} onClick={() => setSelected(t)}
                    className={`w-full text-left px-4 py-3.5 hover:bg-slate-50 transition-colors ${selected?.id === t.id ? 'bg-emerald-50 border-r-2 border-emerald-500' : ''}`}>
                    <div className="flex items-start gap-2.5">
                      <div className="relative shrink-0 mt-0.5">
                        <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-bold text-emerald-700">{t.patient.slice(-2)}</span>
                        </div>
                        {t.unread && (
                          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-blue-500 rounded-full border-2 border-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span className="text-sm font-semibold text-slate-800 truncate">{t.patient}</span>
                          <span className="text-sm text-slate-400 shrink-0">{t.date.replace(', 2026', '')}</span>
                        </div>
                        <p className="text-sm text-slate-500 truncate">{t.concern}</p>
                        <p className="text-sm text-slate-400 truncate mt-0.5">{t.messages[t.messages.length - 1]?.text}</p>
                        <span className={`inline-block mt-1 text-sm px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Thread detail */}
        <div className="lg:col-span-3 bg-white rounded-lg border border-slate-200 flex flex-col" style={{ minHeight: '480px' }}>
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-base">Select a thread to view messages</div>
          ) : (
            <>
              {/* Thread header */}
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-semibold text-slate-800">{selected.patient}</span>
                    {ts && <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${ts.cls}`}>{ts.label}</span>}
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">{selected.concern}</p>
                </div>
                <button
                  onClick={() => navigate('/consultation/selection')}
                  className="text-sm bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap"
                >
                  Convert to Live Consult
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {threadMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.from === 'doctor' ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-xs lg:max-w-sm px-4 py-2.5 rounded-2xl text-sm leading-relaxed
                      ${msg.from === 'doctor' ? 'bg-emerald-50 text-slate-800 rounded-tl-sm' : 'bg-slate-100 text-slate-800 rounded-tr-sm'}`}>
                      <p>{msg.text}</p>
                      <p className="text-slate-400 text-sm mt-1 text-right">{msg.time}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Reply box */}
              {selected.status !== 'closed' && (
                <div className="px-5 py-3.5 border-t border-slate-100">
                  <div className="flex gap-2 items-end">
                    <textarea
                      rows={2}
                      value={reply}
                      onChange={e => setReply(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                      placeholder="Type your response... (Enter to send)"
                      className="flex-1 text-sm border border-slate-200 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
                    />
                    <button onClick={handleSend} disabled={!reply.trim()}
                      className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white text-sm font-semibold rounded-lg transition-colors">
                      Send
                    </button>
                  </div>
                </div>
              )}
              {selected.status === 'closed' && (
                <div className="px-5 py-3 border-t border-slate-100 text-sm text-slate-400 text-center">
                  This thread is closed. Open a new consultation to continue.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
