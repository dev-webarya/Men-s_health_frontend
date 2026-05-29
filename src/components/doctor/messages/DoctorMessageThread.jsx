import { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Save, AlertCircle, FileText, Calendar, Zap } from 'lucide-react';
import MessageBubble from './MessageBubble';
import StatusBadge from './StatusBadge';
import AttachmentActions from '../../common/AttachmentActions';
import doctorMessageService from '../../../services/doctorMessageService';

function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function DoctorMessageThread({
  thread,
  onClose,
  onConvertToConsultation,
  onReplySuccess,
}) {
  const [reply, setReply] = useState('');
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savedDraft, setSavedDraft] = useState(false);
  const [error, setError] = useState('');
  const [showConvertMenu, setShowConvertMenu] = useState(false);
  const [showPrescriptionForm, setShowPrescriptionForm] = useState(false);
  const [showFollowupForm, setShowFollowupForm] = useState(false);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  if (!thread) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-slate-500">Select a message to view details</p>
      </div>
    );
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread.messages]);

  const handleAttachmentChange = (e) => {
    const files = Array.from(e.target.files || []);
    setAttachments((prev) => [...prev, ...files]);
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSendReply = async () => {
    if (!reply.trim()) {
      setError('Please type a message');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = {
        message: reply,
        attachments,
      };

      await doctorMessageService.sendDoctorReply(thread.id, payload);
      
      setReply('');
      setAttachments([]);
      setSavedDraft(false);
      onReplySuccess?.();
    } catch (err) {
      setError(err.message || 'Failed to send reply');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    setLoading(true);
    setError('');

    try {
      await doctorMessageService.saveDraft(thread.id, {
        draft_text: reply,
      });
      setSavedDraft(true);
      setTimeout(() => setSavedDraft(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save draft');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async () => {
    try {
      await doctorMessageService.markThreadRead(thread.id);
      onReplySuccess?.();
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const handleCloseThread = async () => {
    if (!window.confirm('Are you sure you want to close this thread?')) return;
    
    try {
      await doctorMessageService.closeMessageThread(thread.id);
      onReplySuccess?.();
    } catch (err) {
      setError(err.message || 'Failed to close thread');
    }
  };

  const handleConvertToConsultation = async (mode) => {
    try {
      await doctorMessageService.convertThreadToConsultation(thread.id, mode);
      onConvertToConsultation?.(mode);
    } catch (err) {
      setError(err.message || 'Failed to convert to consultation');
    }
  };

  const isThreadClosed = thread.status === 'closed';
  const unreadCount = thread.messages?.filter((m) => !m.read && m.sender !== 'doctor').length || 0;

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header */}
      <div className="border-b border-slate-200 bg-linear-to-r from-slate-50 to-white px-6 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Secure Message</p>
            <h2 className="mt-1 text-xl font-bold text-slate-800">{thread.patient_alias || thread.patient}</h2>
            <p className="mt-1 text-sm text-slate-600">{thread.concern_category}</p>
            <p className="text-xs text-slate-500 mt-1">Created: {formatDate(thread.created_at)}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={thread.status} variant="pill" />
            {unreadCount > 0 && (
              <div className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                {unreadCount} new
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Patient Info Card */}
      <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Patient</p>
            <p className="mt-1 font-semibold text-slate-800">{thread.patient_alias || thread.patient}</p>
          </div>
          {thread.age && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Age</p>
              <p className="mt-1 font-semibold text-slate-800">{thread.age} years</p>
            </div>
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Status</p>
            <p className="mt-1 font-semibold text-slate-800">{thread.status}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Messages</p>
            <p className="mt-1 font-semibold text-slate-800">{thread.messages?.length || 0}</p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-4">
          {thread.messages?.map((msg, idx) => (
            <MessageBubble
              key={idx}
              message={msg.message}
              sender={msg.sender}
              messageType={msg.message_type}
              timestamp={msg.created_at}
              attachments={msg.attachments}
              sensitivityFlag={msg.sensitivity_flag}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 flex gap-2 flex-wrap">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-600 w-full mb-2">Doctor Actions</p>
        
        {unreadCount > 0 && (
          <button
            onClick={handleMarkRead}
            className="rounded-lg bg-blue-100 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-200"
          >
            Mark as Read
          </button>
        )}

        {!isThreadClosed && (
          <>
            <button
              onClick={() => setShowPrescriptionForm(!showPrescriptionForm)}
              className="rounded-lg bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-200 flex items-center gap-1"
            >
              <FileText className="h-3.5 w-3.5" />
              Write consultation note
            </button>

            <button
              onClick={() => setShowPrescriptionForm(!showPrescriptionForm)}
              className="rounded-lg bg-blue-100 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-200 flex items-center gap-1"
            >
              <FileText className="h-3.5 w-3.5" />
              Create prescription
            </button>

            <button
              onClick={() => setShowFollowupForm(!showFollowupForm)}
              className="rounded-lg bg-orange-100 px-3 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-200 flex items-center gap-1"
            >
              <Calendar className="h-3.5 w-3.5" />
              Recommend follow-up
            </button>
          </>
        )}

        <button
          onClick={handleCloseThread}
          disabled={isThreadClosed}
          className="rounded-lg bg-red-100 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed ml-auto"
        >
          Close Thread
        </button>
      </div>

      {/* Convert Menu */}
      {showConvertMenu && (
        <div className="border-t border-slate-200 bg-white px-6 py-3 flex gap-2 flex-wrap">
          <button
            onClick={() => handleConvertToConsultation('video')}
            className="rounded-lg bg-teal-100 px-4 py-2 text-sm font-bold text-teal-700 transition hover:bg-teal-200"
          >
            Convert to Video
          </button>
          <button
            onClick={() => handleConvertToConsultation('audio')}
            className="rounded-lg bg-teal-100 px-4 py-2 text-sm font-bold text-teal-700 transition hover:bg-teal-200"
          >
            Convert to Audio
          </button>
          <button
            onClick={() => handleConvertToConsultation('chat')}
            className="rounded-lg bg-teal-100 px-4 py-2 text-sm font-bold text-teal-700 transition hover:bg-teal-200"
          >
            Convert to Chat
          </button>
        </div>
      )}

      {/* Reply Area */}
      {!isThreadClosed && (
        <div className="border-t border-slate-200 bg-white px-6 py-4">
          {error && (
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          {savedDraft && (
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
              ✓ Draft saved
            </div>
          )}

          <div className="space-y-3">
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.ctrlKey) {
                  handleSendReply();
                }
              }}
              placeholder="Type your response to patient... (Ctrl+Enter to send)"
              className="w-full resize-none rounded-lg border border-slate-200 p-3 text-sm outline-none focus:ring-2 focus:ring-teal-400"
              rows={3}
            />

            {/* Attachments Preview */}
            {attachments.length > 0 && (
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="mb-2 text-xs font-bold text-slate-600">Attachments ({attachments.length})</p>
                <div className="space-y-1">
                  {attachments.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm text-slate-700">
                      <span className="truncate">{file.name}</span>
                      <button
                        onClick={() => removeAttachment(idx)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reply Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-200 flex items-center gap-2"
              >
                <Paperclip className="h-4 w-4" />
              </button>

              <button
                onClick={handleSendReply}
                disabled={!reply.trim() || loading}
                className="ml-auto rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
                Send Reply
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            onChange={handleAttachmentChange}
            className="hidden"
            multiple
          />
        </div>
      )}
    </div>
  );
}
