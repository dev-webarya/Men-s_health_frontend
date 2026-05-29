import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock3, MessageSquareText, ShieldCheck, Stethoscope } from 'lucide-react';
import MessageCompose from './MessageCompose';
import MessageThread from './MessageThread';
import { patientApi, uploadApi } from '../../apis/backendEndpoints';
import { useConsultationRatings } from '../../context/ConsultationRatingContext';
import { buildMessageConsultation } from '../../utils/consultationRatings';

const STATUS_STYLES = {
  'Awaiting Reply': 'bg-yellow-100 text-yellow-700',
  Replied: 'bg-emerald-100 text-emerald-700',
};

function normalizeThread(thread) {
  const status = String(thread.status || '').toLowerCase() === 'replied' ? 'Replied' : 'Awaiting Reply';
  const messages = Array.isArray(thread.messages) ? thread.messages : [];
  const messageAttachments = messages.flatMap((message) => message.files || message.attachments || []);
  const attachments = [...(thread.attachments || []), ...messageAttachments]
    .map((item) => (typeof item === 'string' ? item : item?.name || item?.filename || item?.url || item?.file_url))
    .filter(Boolean);

  return {
    id: thread.id || thread._id,
    doctorId: thread.doctor_id || thread.doctorId,
    doctor: thread.doctor_name || thread.doctor || thread.doctorName || 'Assigned Doctor',
    specialty: thread.specialty || 'Verified specialist',
    concernCategory: thread.concern_category || thread.concernCategory || thread.concern_category_id || '',
    subject: thread.subject || 'Secure message',
    status,
    statusTone: STATUS_STYLES[status] || 'bg-slate-100 text-slate-600',
    notificationLabel: thread.notificationLabel || 'Secure message thread',
    responseWindow: thread.responseWindow || (status === 'Replied' ? 'Doctor replied' : 'Awaiting doctor reply'),
    attachments,
    messages: messages.map((message) => ({
      id: message.id || message._id || `${thread.id || thread._id}-${message.created_at || Date.now()}`,
      sender: String(message.sender || '').toLowerCase() === 'doctor' ? 'Doctor' : 'Patient',
      timestamp: message.created_at || message.timestamp || new Date().toISOString(),
      content: message.message || message.content || '',
      status: message.status || status,
    })),
  };
}

async function uploadMessageFiles(files = [], threadId = 'message-thread') {
  const uploads = [];
  for (const file of files || []) {
    if (file?.url || file?.file_url) {
      uploads.push(file);
      continue;
    }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', `mens-health/messages/${threadId}`);
    formData.append('doc_type', 'message_attachment');
    const uploaded = await uploadApi.uploadSingleFile(formData);
    uploads.push({
      name: uploaded.filename || file.name,
      size: uploaded.size || file.size || 0,
      type: file.type || uploaded.format || '',
      url: uploaded.url,
      file_url: uploaded.url,
      download_url: uploaded.download_url || uploaded.url,
      public_id: uploaded.public_id,
    });
  }
  return uploads;
}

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
  const [threads, setThreads] = useState([]);
  const [isComposing, setIsComposing] = useState(false);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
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

  const loadMessageThreads = useCallback(async () => {
    setLoading(true);
    setNotice('');
    try {
      const items = await patientApi.getMessageThreads();
      const nextThreads = Array.isArray(items) ? items.map(normalizeThread).filter((thread) => thread.id) : [];
      setThreads(nextThreads);
    } catch (err) {
      setNotice(err.message || 'Unable to load message threads.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessageThreads();
  }, [loadMessageThreads]);

  useEffect(() => {
    if (loading || threads.length === 0) return;
    if (!selectedThreadId || threads.some((thread) => thread.id === selectedThreadId)) return;
    setSearchParams({ thread: threads[0].id }, { replace: true });
  }, [loading, selectedThreadId, setSearchParams, threads]);

  const handleSelectThread = (threadId) => {
    setSearchParams({ thread: threadId });
    setIsComposing(false);
  };

  const handleContinueConversation = async ({ message, files = [] }) => {
    if (!selectedThread) return;
    try {
      const uploadedFiles = await uploadMessageFiles(files, selectedThread.id);
      await patientApi.addMessageToThread(selectedThread.id, {
        message,
        files: uploadedFiles,
      });
      await loadMessageThreads();
      setIsComposing(false);
      setSearchParams({ thread: selectedThread.id });
    } catch (err) {
      setNotice(err.message || 'Unable to send message.');
    }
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

      {(loading || notice) && (
        <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
          notice ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-white text-slate-500'
        }`}>
          {notice || 'Loading message threads...'}
        </div>
      )}

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-5 min-h-[500px] sm:min-h-[700px]">
        <div className="lg:col-span-2 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-base font-bold text-slate-900">Threads</h2>
            <p className="mt-1 text-sm text-slate-500">
              Replies stay private, attachments remain linked, and notifications stay neutral.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {!loading && threads.length === 0 && (
              <div className="p-5 text-sm text-slate-500">
                No secure message threads found.
              </div>
            )}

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
            />
          )}
        </div>
      </div>
    </div>
  );
}
