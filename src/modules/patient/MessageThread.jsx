import React from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import ConsultationRatingAction from '../../components/common/ConsultationRatingAction';

function formatTimestamp(value) {
  const date = new Date(value);
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MessageThread({
  thread,
  onContinueConversation,
  onConvert,
}) {
  if (!thread) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[28px] border border-slate-200 bg-white text-slate-400 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Secure Messages</p>
        <p className="mt-2 text-lg font-semibold text-slate-700">Select a thread</p>
        <p className="mt-1 text-sm text-slate-500">Doctor replies, attachments, and care notes will appear here.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{thread.subject}</h3>
            <p className="mt-1 text-sm text-slate-500">{thread.doctor} • {thread.specialty}</p>
            <p className="mt-2 text-xs text-slate-400">{thread.notificationLabel}</p>
            <p className="mt-2 text-sm text-slate-600">Response Window: {thread.responseWindow}</p>
            <p className="mt-1 text-sm text-slate-600">Recommended Next Mode: {thread.recommendedMode}</p>
            <p className="mt-1 text-sm text-slate-600">Attachments: {thread.attachments?.length || 0}</p>
          </div>
          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${thread.statusTone}`}>
            {thread.status}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {thread.messages.map((item) => (
          <div
            key={item.id}
            className={`rounded-md border p-3 ${
              item.sender === 'Doctor'
                ? 'border-emerald-200 bg-white shadow-sm'
                : 'border-slate-200 bg-white shadow-sm'
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{item.sender}</p>
                <p className="text-xs text-slate-500">{formatTimestamp(item.timestamp)}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                item.sender === 'Doctor' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
              }`}>
                {item.status}
              </span>
            </div>
            <p className="whitespace-pre-line text-sm leading-6 text-slate-700">{item.content}</p>
          </div>
        ))}

        {thread.attachments?.length > 0 && (
          <div className="rounded-md border border-slate-200 bg-white p-3 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-slate-500" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Attachments</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {thread.attachments.map((attachment) => (
                <span
                  key={attachment}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600"
                >
                  {attachment}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <button
            onClick={onContinueConversation}
            className="rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
          >
            Continue conversation
          </button>
          <div className="grid grid-cols-3 gap-2">
            {['Video', 'Audio', 'Chat'].map((mode) => (
              <button
                key={mode}
                onClick={() => onConvert?.(mode)}
                className="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-200 px-3 py-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
              >
                {mode}
                <ArrowRight className="h-3 w-3" />
              </button>
            ))}
          </div>
          <div className="md:self-center">
            <ConsultationRatingAction
              consultationId={thread.id}
              buttonClassName="inline-flex items-center rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              alreadyRatedClassName="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
