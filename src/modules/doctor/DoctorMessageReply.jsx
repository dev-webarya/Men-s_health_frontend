import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, Send, AlertCircle, Shield } from 'lucide-react';
import AttachmentActions from '../../components/common/AttachmentActions';
import { useDoctorConsultationRequests } from '../../hooks/useDoctorConsultationRequests';
import { formatRequestTime } from '../../services/doctorConsultationStore';
import { THREAD_STATUS } from '../../utils/constants/consultation';

function normalizeFiles(files) {
  return Array.from(files || []).filter(Boolean).map((file, index) => {
    if (typeof file === 'string') return file;
    return {
      name: file?.name || file?.fileName || `uploaded-file-${index + 1}`,
      size: file?.size || 0,
      type: file?.type || '',
      url: file?.url || file?.href || file?.dataUrl || '',
    };
  });
}

function buildThreadStatus(request, replyCount = 0) {
  if (request.status === 'completed' || request.status === 'closed') return 'closed';
  if (replyCount > 0) return 'awaiting_patient_reply';
  return 'awaiting_provider_reply';
}

function buildThreadFromRequest(request, replies = []) {
  const intake = request.intakeData || {};
  const attachments = normalizeFiles(intake.uploadedReports || intake.files || []);
  const patientMessage = {
    from: 'patient',
    text: intake.description || request.detail || 'Patient submitted a secure message consultation.',
    time: formatRequestTime(request.createdAt),
    attachments,
  };

  return {
    id: request.id,
    requestId: request.id,
    patient: request.patient,
    patientName: request.patientName,
    concern: request.concern,
    status: buildThreadStatus(request, replies.length),
    date: formatRequestTime(request.createdAt),
    paymentStatus: request.paymentStatus,
    unread: !request.notificationRead,
    intakeData: intake,
    messages: [patientMessage],
    doctorName: request.doctorName,
    doctorSpecialty: request.doctorSpecialty,
    fee: request.fee,
  };
}

function DetailTile({ label, value, className = '' }) {
  return (
    <div className={`rounded-lg px-3 py-2.5 text-sm ${className || 'bg-slate-50 text-slate-700'}`}>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-600">{label}</p>
      <p className="mt-1 font-semibold">{value || 'Not available'}</p>
    </div>
  );
}

export default function DoctorMessageReply() {
  const navigate = useNavigate();
  const { threadId } = useParams();
  const { requests, updateRequest } = useDoctorConsultationRequests();
  const [reply, setReply] = useState('');
  const [replies, setReplies] = useState({});
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Find the thread from requests
  const request = requests.find((req) => req.id === threadId && req.type === 'Message');
  const thread = request ? buildThreadFromRequest(request, replies[threadId] || []) : null;

  useEffect(() => {
    if (request && !request.notificationRead) {
      updateRequest(threadId, { notificationRead: true });
    }
  }, [threadId, request, updateRequest]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [replies]);

  if (!thread) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-50">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-slate-400" />
          <p className="mt-2 text-lg font-semibold text-slate-700">Message not found</p>
          <p className="mt-1 text-sm text-slate-500">This message may have been deleted or you may not have access.</p>
          <button
            type="button"
            onClick={() => navigate('/doctor/messages')}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700"
          >
            Back to messages
          </button>
        </div>
      </div>
    );
  }

  const threadMessages = [...thread.messages, ...(replies[threadId] || [])];
  const threadAttachments = threadMessages.flatMap((message) => message.attachments || []);
  const status = THREAD_STATUS[buildThreadStatus(thread, (replies[threadId] || []).length)] || THREAD_STATUS.awaiting_provider_reply;
  const intake = thread.intakeData || {};

  const handleSend = async () => {
    if (!reply.trim() || !thread) return;

    setLoading(true);
    const doctorMessage = { 
      from: 'doctor', 
      text: reply.trim(), 
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    setReplies((current) => ({
      ...current,
      [threadId]: [...(current[threadId] || []), doctorMessage],
    }));

    if (thread.requestId) {
      updateRequest(thread.requestId, {
        status: 'provider_assigned',
        notificationRead: true,
      });
    }

    setReply('');
    setLoading(false);
  };

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/doctor/messages')}
              className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
              aria-label="Back to messages"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Secure Message</p>
              <p className="text-lg font-bold text-slate-800">{thread.concern}</p>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${status.cls}`}>
            {status.label}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Messages Area */}
        <div className="flex flex-1 flex-col bg-white">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
            <div className="space-y-3">
              {threadMessages.map((message, index) => (
                <div
                  key={`${message.time}-${index}`}
                  className={`flex ${message.from === 'doctor' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                      message.from === 'doctor'
                        ? 'rounded-br-md bg-teal-600 text-white'
                        : 'rounded-bl-md border border-slate-100 bg-white text-slate-900'
                    }`}
                  >
                    <p className={`mb-1 text-[11px] font-black uppercase tracking-wide ${
                      message.from === 'doctor' ? 'text-teal-50' : 'text-teal-700'
                    }`}>
                      {message.from === 'doctor' ? 'Doctor' : 'Patient'}
                    </p>
                    <p className="leading-6 overflow-wrap">{message.text}</p>
                    {message.attachments?.length > 0 && (
                      <div className="mt-2">
                        <AttachmentActions files={message.attachments} compact />
                      </div>
                    )}
                    <p className={`mt-2 text-[11px] font-medium ${
                      message.from === 'doctor' ? 'text-teal-50' : 'text-slate-500'
                    }`}>
                      {message.time}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Reply Area */}
          {thread.status !== 'closed' ? (
            <div className="border-t border-slate-200 bg-slate-50 px-4 py-4 sm:px-6">
              <div className="flex gap-2">
                <textarea
                  rows={3}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Type your message to patient..."
                  className="flex-1 resize-none rounded-lg border border-slate-200 p-3 text-sm outline-none focus:ring-2 focus:ring-teal-400"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!reply.trim() || loading}
                  className="rounded-lg bg-teal-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <Shield className="h-4 w-4" />
                Doctor online · Encrypted and confidential.
              </p>
            </div>
          ) : (
            <div className="border-t border-slate-200 bg-slate-50 px-4 py-4 text-center sm:px-6">
              <div className="inline-flex items-center gap-2 text-sm text-slate-600">
                <Lock className="h-4 w-4" />
                This thread is closed.
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="hidden w-80 border-l border-slate-200 bg-white px-5 py-4 overflow-y-auto lg:block">
          {/* Status Tiles */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            <DetailTile label="Status" value="Active" className="bg-emerald-50 text-emerald-700" />
            <DetailTile label="Connection" value="connected" className="bg-blue-50 text-blue-700" />
            <DetailTile label="Payment" value={thread.paymentStatus === 'paid' ? 'success' : 'pending'} className="bg-green-50 text-green-700" />
            <DetailTile label="Doctor" value={thread.doctorName || 'Dr. Assigned'} />
          </div>

          {/* Patient Details */}
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600 mb-3">Patient details</p>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-100 overflow-hidden">
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Patient</span>
                <span className="overflow-wrap font-semibold text-slate-800">{thread.patientName || thread.patient}</span>
              </div>
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Code</span>
                <span className="overflow-wrap font-semibold text-slate-800">{thread.patient}</span>
              </div>
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Concern</span>
                <span className="overflow-wrap font-semibold text-slate-800">{thread.concern}</span>
              </div>
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Age / Gender</span>
                <span className="overflow-wrap font-semibold text-slate-800">{[intake.age, intake.gender].filter(Boolean).join(' / ') || 'Not shared'}</span>
              </div>
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Language</span>
                <span className="overflow-wrap font-semibold text-slate-800">{intake.language || 'Not shared'}</span>
              </div>
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Duration</span>
                <span className="overflow-wrap font-semibold text-slate-800">{intake.duration || 'Not shared'}</span>
              </div>
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Medications</span>
                <span className="overflow-wrap font-semibold text-slate-800">{intake.medications || 'Not shared'}</span>
              </div>
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Phone</span>
                <span className="overflow-wrap font-semibold text-slate-800">{intake.phoneNumber || intake.phone || 'Not shared'}</span>
              </div>
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Email</span>
                <span className="overflow-wrap font-semibold text-slate-800">{intake.email || 'Not shared'}</span>
              </div>
            </div>
          </div>

          {/* Attachments */}
          {threadAttachments.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600 mb-3">Uploaded reports</p>
              <AttachmentActions files={threadAttachments} compact />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
