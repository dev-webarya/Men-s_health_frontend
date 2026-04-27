import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock3, MessageSquareText, ShieldCheck, Stethoscope } from 'lucide-react';
import MessageCompose from './MessageCompose';
import MessageThread from './MessageThread';
import {
  appendThreadMessage,
  getStoredThreads,
} from './patientPanelData';
import { useConsultationRatings } from '../../context/ConsultationRatingContext';
import { buildMessageConsultation } from '../../utils/consultationRatings';

const STATUS_STYLES = {
  'Awaiting Reply': 'bg-yellow-100 text-yellow-700',
  Replied: 'bg-emerald-100 text-emerald-700',
};

const CONVERT_PATHS = {
  Video: '/video',
  Audio: '/audio',
  Chat: '/chat',
};

function InitialAvatar({ name }) {
  const initials = name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-700">
      {initials}
    </div>
  );
}

function StatTile({ icon, label, value, tone }) {
  return (
    <div className={`rounded-2xl border border-slate-200 p-4 ${tone}`}>
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
        {React.createElement(icon, { className: 'h-5 w-5' })}
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

export default function PatientMessages() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [threads, setThreads] = useState(() => getStoredThreads());
  const [isComposing, setIsComposing] = useState(false);
  const { syncConsultations } = useConsultationRatings();

  const selectedThreadId = searchParams.get('thread') || threads[0]?.id || null;
  const selectedThread = useMemo(
    () => threads.find((thread) => thread.id === selectedThreadId) || null,
    [threads, selectedThreadId]
  );

  const stats = useMemo(() => {
    const replied = threads.filter((thread) => thread.status === 'Replied').length;
    const waiting = threads.filter((thread) => thread.status !== 'Replied').length;

    return [
      { label: 'Active Threads', value: String(threads.length), icon: MessageSquareText, tone: 'bg-white' },
      { label: 'Awaiting Reply', value: String(waiting), icon: Clock3, tone: 'bg-white' },
      { label: 'Doctor Replies', value: String(replied), icon: Stethoscope, tone: 'bg-white' },
      { label: 'Privacy', value: 'Alias On', icon: ShieldCheck, tone: 'bg-white' },
    ];
  }, [threads]);

  useEffect(() => {
    syncConsultations(threads.map((thread) => buildMessageConsultation(thread)).filter(Boolean));
  }, [syncConsultations, threads]);

  const handleSelectThread = (threadId) => {
    setSearchParams({ thread: threadId });
    setIsComposing(false);
  };

  const handleContinueConversation = ({ message, files = [] }) => {
    if (!selectedThread) return;
    const updated = appendThreadMessage(selectedThread.id, message, files);
    const nextThreads = getStoredThreads();
    setThreads(nextThreads);
    syncConsultations(nextThreads.map((thread) => buildMessageConsultation(thread)).filter(Boolean));
    setIsComposing(false);
    if (updated) {
      setSearchParams({ thread: updated.id });
    }
  };

  const handleConvert = (mode) => {
    const path = CONVERT_PATHS[mode];
    if (!path || !selectedThread) return;
    navigate(path, {
      state: {
        fromMessageThread: true,
        concernCategory: selectedThread.concernCategory,
        doctorName: selectedThread.doctor,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Secure Messages</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Privacy-first asynchronous care with attachments, written replies, and easy conversion to live consults.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => navigate('/message')}
            className="rounded-2xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
          >
            Start new message
          </button>
          <button
            onClick={() => selectedThread && setIsComposing(true)}
            disabled={!selectedThread}
            className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Continue thread
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((item) => (
          <StatTile key={item.label} icon={item.icon} label={item.label} value={item.value} tone={item.tone} />
        ))}
      </div>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-5 min-h-[500px] sm:min-h-[700px]">
        <div className="lg:col-span-2 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-base font-bold text-slate-900">Threads</h2>
            <p className="mt-1 text-sm text-slate-500">
              Replies stay private, attachments remain linked, and notifications stay neutral.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {threads.map((thread) => (
              <button
                key={thread.id}
                onClick={() => handleSelectThread(thread.id)}
                className={`w-full border-l-2 p-4 text-left transition-colors hover:bg-white ${
                  selectedThreadId === thread.id ? 'border-teal-500 bg-white shadow-sm' : 'border-transparent bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <InitialAvatar name={thread.doctor} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-semibold text-slate-900">{thread.subject}</p>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLES[thread.status] || 'bg-slate-100 text-slate-600'}`}>
                        {thread.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{thread.doctor} • {thread.specialty}</p>
                    <p className="mt-2 text-xs text-slate-400">{thread.responseWindow}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-5">
          {isComposing && selectedThread ? (
            <MessageCompose
              doctor={{ name: selectedThread.doctor, specialty: selectedThread.specialty }}
              concernCategory={selectedThread.concernCategory}
              defaultSubject={selectedThread.subject}
              ctaLabel="Send Secure Follow-Up"
              onSubmit={handleContinueConversation}
              onCancel={() => setIsComposing(false)}
            />
          ) : (
            <MessageThread
              thread={selectedThread}
              onContinueConversation={() => setIsComposing(true)}
              onConvert={handleConvert}
            />
          )}
        </div>
      </div>
    </div>
  );
}
