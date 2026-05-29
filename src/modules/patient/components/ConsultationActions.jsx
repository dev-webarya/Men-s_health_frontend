import React, { useMemo, useState } from 'react';

const ACTION_TABS = [
  { id: 'video', label: 'Video Consult' },
  { id: 'audio', label: 'Audio Consult' },
  { id: 'chat', label: 'Chat Consult' },
  { id: 'message', label: 'Message' },
];

function formatModeLabel(mode) {
  const normalized = String(mode || '').trim().toLowerCase();
  if (!normalized) return 'consultation';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function formatTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ConsultationActions({
  doctor,
  selectedMode,
  consultationType,
  selectedDate,
  selectedTime,
  accessStatus,
  activeAction,
  consultationActive,
  chatMessages = [],
  messageEntries = [],
  isDoctorTyping = false,
  onActionChange,
  onStartAction,
  onEndAction,
  onSendChatMessage,
  onSendDoctorMessage,
}) {
  const [chatInput, setChatInput] = useState('');
  const [messageInput, setMessageInput] = useState('');

  const unlockedActions = useMemo(() => (
    ACTION_TABS.map((item) => ({
      ...item,
      enabled: accessStatus === 'ready' && (item.id === 'message' || item.id === selectedMode),
    }))
  ), [accessStatus, selectedMode]);

  const scheduleLabel = consultationType === 'scheduled'
    ? `${selectedDate || 'Selected date'}${selectedTime ? ` | ${selectedTime}` : ''}`
    : 'Consult now';

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Step 4</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {consultationActive ? 'Consultation Live' : 'Consultation Ready'}
          </h3>
          <p className="mt-2 text-base text-slate-600">
            Your {formatModeLabel(selectedMode)} follow-up with {doctor.name} is {consultationActive ? 'live now' : 'ready'} inside the patient panel.
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {consultationType === 'scheduled' ? `Scheduled for ${scheduleLabel}` : 'Ready to start now'}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {unlockedActions.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => item.enabled && onActionChange?.(item.id)}
            disabled={!item.enabled}
            className={`rounded-2xl px-5 py-3 text-base font-semibold transition-colors ${
              activeAction === item.id
                ? 'bg-teal-600 text-white'
                : item.enabled
                  ? 'border border-slate-200 bg-white text-slate-700 hover:border-teal-200'
                  : 'border border-slate-200 bg-slate-100 text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {(activeAction === 'video' || activeAction === 'audio') && (
          <CallWorkspace
            doctor={doctor}
            actionId={activeAction}
            selectedMode={selectedMode}
            consultationActive={consultationActive}
            onStartAction={onStartAction}
            onEndAction={onEndAction}
          />
        )}

        {activeAction === 'chat' && (
          <ChatWorkspace
            doctor={doctor}
            enabled={selectedMode === 'chat'}
            consultationActive={consultationActive}
            messages={chatMessages}
            chatInput={chatInput}
            isDoctorTyping={isDoctorTyping}
            onChatInputChange={setChatInput}
            onStartAction={onStartAction}
            onEndAction={onEndAction}
            onSendChatMessage={() => {
              if (!chatInput.trim()) return;
              onSendChatMessage?.(chatInput.trim());
              setChatInput('');
            }}
          />
        )}

        {activeAction === 'message' && (
          <MessageWorkspace
            doctor={doctor}
            entries={messageEntries}
            messageInput={messageInput}
            onMessageInputChange={setMessageInput}
            onSendDoctorMessage={() => {
              if (!messageInput.trim()) return;
              onSendDoctorMessage?.(messageInput.trim());
              setMessageInput('');
            }}
          />
        )}
      </div>
    </div>
  );
}

function CallWorkspace({
  doctor,
  actionId,
  selectedMode,
  consultationActive,
  onStartAction,
  onEndAction,
}) {
  const enabled = selectedMode === actionId;
  const title = actionId === 'video' ? 'Video Room' : 'Audio Room';

  if (!enabled) {
    return (
      <LockedState
        title={title}
        description={`Select ${formatModeLabel(actionId)} in Step 1 to unlock this room.`}
      />
    );
  }

  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{title}</p>
      <h4 className="mt-3 text-xl font-bold text-slate-900">{doctor.name}</h4>
      <p className="mt-2 text-base text-slate-600">
        {consultationActive
          ? `${formatModeLabel(actionId)} consultation is live inside the dashboard.`
          : `${formatModeLabel(actionId)} follow-up is ready to start with the same doctor.`}
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => (consultationActive ? onEndAction?.() : onStartAction?.(actionId))}
          className={`rounded-2xl px-5 py-3 text-base font-semibold ${
            consultationActive ? 'bg-slate-900 text-white' : 'bg-teal-600 text-white hover:bg-teal-700'
          }`}
        >
          {consultationActive ? `End ${formatModeLabel(actionId)} Session` : actionId === 'video' ? 'Start Video Call' : 'Start Audio Call'}
        </button>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {consultationActive ? 'Secure session active' : 'Ready when you are'}
        </div>
      </div>
    </div>
  );
}

function ChatWorkspace({
  doctor,
  enabled,
  consultationActive,
  messages,
  chatInput,
  isDoctorTyping,
  onChatInputChange,
  onStartAction,
  onEndAction,
  onSendChatMessage,
}) {
  if (!enabled) {
    return (
      <LockedState
        title="Chat Workspace"
        description="Select Chat in Step 1 to unlock live chat with the same doctor."
      />
    );
  }

  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Live Chat</p>
          <h4 className="mt-2 text-xl font-bold text-slate-900">{doctor.name}</h4>
        </div>
        <button
          type="button"
          onClick={() => (consultationActive ? onEndAction?.() : onStartAction?.('chat'))}
          className={`rounded-2xl px-5 py-3 text-base font-semibold ${
            consultationActive ? 'bg-slate-900 text-white' : 'bg-teal-600 text-white hover:bg-teal-700'
          }`}
        >
          {consultationActive ? 'End Chat Session' : 'Open Chat'}
        </button>
      </div>

      {consultationActive ? (
        <>
          <div className="mt-5 max-h-72 space-y-3 overflow-y-auto rounded-[24px] border border-slate-200 bg-slate-50 p-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'patient' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xl rounded-[22px] px-4 py-3 text-sm leading-6 ${
                    message.sender === 'patient'
                      ? 'rounded-br-sm bg-teal-600 text-white'
                      : 'rounded-bl-sm bg-white text-slate-700 shadow-sm'
                  }`}
                >
                  <p>{message.text}</p>
                  <p className={`mt-2 text-xs ${message.sender === 'patient' ? 'text-teal-100' : 'text-slate-400'}`}>
                    {formatTime(message.timestamp)}
                  </p>
                </div>
              </div>
            ))}

            {isDoctorTyping && (
              <div className="rounded-[22px] rounded-bl-sm bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                {doctor.name} is typing...
              </div>
            )}
          </div>

          <div className="mt-4 flex gap-3">
            <input
              value={chatInput}
              onChange={(event) => onChatInputChange(event.target.value)}
              placeholder="Write your follow-up message"
              className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-teal-500"
            />
            <button
              type="button"
              onClick={onSendChatMessage}
              disabled={!chatInput.trim()}
              className="rounded-2xl bg-teal-600 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-teal-700 disabled:bg-slate-300"
            >
              Send
            </button>
          </div>
        </>
      ) : (
        <p className="mt-5 text-base text-slate-600">
          Open the chat to continue the discussion with the same doctor in real time.
        </p>
      )}
    </div>
  );
}

function MessageWorkspace({
  doctor,
  entries,
  messageInput,
  onMessageInputChange,
  onSendDoctorMessage,
}) {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Secure Message</p>
      <h4 className="mt-2 text-xl font-bold text-slate-900">Message {doctor.name}</h4>
      <p className="mt-2 text-base text-slate-600">
        Send a follow-up note inside the dashboard. It will stay attached to the same doctor.
      </p>

      <div className="mt-5 max-h-64 space-y-3 overflow-y-auto rounded-[24px] border border-slate-200 bg-slate-50 p-4">
        {entries.length === 0 && (
          <p className="text-sm text-slate-500">No secure follow-up messages sent yet.</p>
        )}

        {entries.map((entry) => (
          <div key={entry.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-base font-semibold text-slate-900">{entry.sender === 'patient' ? 'You' : doctor.name}</p>
              <p className="text-xs text-slate-400">{formatTime(entry.timestamp)}</p>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{entry.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        <textarea
          value={messageInput}
          onChange={(event) => onMessageInputChange(event.target.value)}
          rows={4}
          placeholder="Write a secure follow-up message for the same doctor"
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-teal-500"
        />
        <button
          type="button"
          onClick={onSendDoctorMessage}
          disabled={!messageInput.trim()}
          className="rounded-2xl bg-teal-600 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-teal-700 disabled:bg-slate-300"
        >
          Send Message
        </button>
      </div>
    </div>
  );
}

function LockedState({ title, description }) {
  return (
    <div className="rounded-[24px] border border-dashed border-slate-300 bg-slate-50 p-5">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{title}</p>
      <p className="mt-3 text-base text-slate-600">{description}</p>
    </div>
  );
}
