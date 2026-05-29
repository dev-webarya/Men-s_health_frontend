import { FileText, Download, AlertTriangle } from 'lucide-react';
import AttachmentActions from '../../common/AttachmentActions';

function formatTime(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function MessageBubble({
  message,
  sender = 'patient', // 'patient', 'doctor', or 'system'
  messageType = 'text', // 'text', 'attachment', 'prescription', 'followup'
  timestamp,
  attachments = [],
  sensitivityFlag = false,
}) {
  const isDoctor = sender === 'doctor';
  const isSystem = sender === 'system';

  // System message
  if (isSystem) {
    return (
      <div className="flex justify-center py-4">
        <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600">
          {message}
        </div>
      </div>
    );
  }

  // Regular message bubble
  const bubbleClass = isDoctor
    ? 'rounded-br-md bg-teal-600 text-white'
    : 'rounded-bl-md border border-slate-100 bg-white text-slate-900';

  const senderLabelClass = isDoctor ? 'text-teal-50' : 'text-teal-700';
  const timeClass = isDoctor ? 'text-teal-50' : 'text-slate-500';

  return (
    <div className={`flex ${isDoctor ? 'justify-end' : 'justify-start'} mb-3`}>
      <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm shadow-sm ${bubbleClass}`}>
        {/* Sender badge */}
        <p className={`mb-1 text-[11px] font-black uppercase tracking-wide ${senderLabelClass}`}>
          {isDoctor ? 'Doctor' : 'Patient'}
        </p>

        {/* Main message text */}
        {message && (
          <p className="mb-2 leading-6 whitespace-pre-wrap">{message}</p>
        )}

        {/* Attachment section */}
        {attachments.length > 0 && (
          <div className="mt-3 space-y-2">
            {/* Sensitivity warning */}
            {sensitivityFlag && (
              <div className={`flex items-center gap-2 rounded px-2 py-1 text-xs ${
                isDoctor
                  ? 'bg-teal-700 text-teal-50'
                  : 'bg-yellow-50 text-yellow-700'
              }`}>
                <AlertTriangle className="h-3 w-3" />
                <span>Sensitive document - Handle with care</span>
              </div>
            )}
            <AttachmentActions files={attachments} compact />
          </div>
        )}

        {/* Prescription section */}
        {messageType === 'prescription' && message.prescription && (
          <div className={`mt-3 rounded-lg border ${
            isDoctor
              ? 'border-teal-500 bg-teal-700'
              : 'border-purple-200 bg-purple-50'
          } p-3`}>
            <div className={`flex items-center gap-2 font-semibold mb-2 ${
              isDoctor ? 'text-teal-50' : 'text-purple-700'
            }`}>
              <FileText className="h-4 w-4" />
              Prescription
            </div>
            <div className={`space-y-1 text-sm ${isDoctor ? 'text-teal-50' : 'text-purple-600'}`}>
              <p><span className="font-semibold">Medication:</span> {message.prescription.medication}</p>
              <p><span className="font-semibold">Dosage:</span> {message.prescription.dosage}</p>
              <p><span className="font-semibold">Duration:</span> {message.prescription.duration}</p>
              {message.prescription.instructions && (
                <p><span className="font-semibold">Instructions:</span> {message.prescription.instructions}</p>
              )}
            </div>
          </div>
        )}

        {/* Follow-up section */}
        {messageType === 'followup' && message.followup && (
          <div className={`mt-3 rounded-lg border ${
            isDoctor
              ? 'border-teal-500 bg-teal-700'
              : 'border-pink-200 bg-pink-50'
          } p-3`}>
            <div className={`flex items-center gap-2 font-semibold mb-2 ${
              isDoctor ? 'text-teal-50' : 'text-pink-700'
            }`}>
              📅 Follow-up Recommended
            </div>
            <div className={`text-sm ${isDoctor ? 'text-teal-50' : 'text-pink-600'}`}>
              <p><span className="font-semibold">Period:</span> {message.followup.period}</p>
              {message.followup.notes && (
                <p className="mt-1">{message.followup.notes}</p>
              )}
            </div>
          </div>
        )}

        {/* Timestamp and status */}
        <div className={`mt-2 flex items-center justify-end gap-2 text-[11px] font-medium ${timeClass}`}>
          <span>{formatTime(timestamp)}</span>
          {!isDoctor && sender === 'patient' && (
            <span className="text-xs">✓</span>
          )}
        </div>
      </div>
    </div>
  );
}
