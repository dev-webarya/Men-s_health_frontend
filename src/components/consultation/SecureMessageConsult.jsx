import { useState } from 'react';
import {
  CalendarDays,
  CheckCircle,
  Clock,
  FileText,
  Lock,
  MessageCircle,
  PhoneCall,
  Send,
  Shield,
  Upload,
  Video,
} from 'lucide-react';
import ConsultationCompletedScreen from './ConsultationCompletedScreen';
import AttachmentActions from '../common/AttachmentActions';
import { messageConsultationApi, uploadApi } from '../../apis/backendEndpoints';

const threadStatuses = ['Draft', 'Submitted', 'Awaiting Doctor Reply', 'Doctor Replied', 'Closed'];

function StepProgress() {
  const steps = [
    { num: 1, label: 'Intake' },
    { num: 2, label: 'Payment' },
    { num: 3, label: 'Message' },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        {steps.map((step, index) => (
          <div key={step.num} className="flex min-w-0 flex-1 items-center gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black ${
              step.num < 3
                ? 'bg-emerald-500 text-white'
                : 'bg-teal-600 text-white ring-4 ring-teal-100'
            }`}>
              {step.num < 3 ? <CheckCircle className="h-5 w-5" /> : step.num}
            </div>
            <div className="min-w-0">
              <p className={`text-sm font-bold ${step.num === 3 ? 'text-teal-700' : 'text-slate-700'}`}>
                Step {step.num}
              </p>
              <p className="truncate text-xs text-slate-500">{step.label}</p>
            </div>
            {index < steps.length - 1 && (
              <div className="hidden h-1 flex-1 rounded-full bg-emerald-100 sm:block">
                <div className="h-full rounded-full bg-emerald-500" />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function normalizeFiles(files) {
  return Array.from(files || []).filter(Boolean);
}

function getFileName(file) {
  if (typeof file === 'string') return file;
  return file?.name || file?.fileName || file?.file_name || '';
}

async function uploadSecureMessageFiles(files = [], threadId = 'message') {
  const uploads = [];
  for (const file of files || []) {
    if (typeof file === 'string') {
      uploads.push({ name: file, file_name: file, url: '', file_url: '', download_url: '' });
      continue;
    }
    if (file?.url || file?.file_url) {
      uploads.push({
        ...file,
        name: file.name || file.file_name || file.filename || 'Document',
        file_name: file.file_name || file.name || file.filename || 'Document',
        url: file.url || file.file_url || '',
        file_url: file.file_url || file.url || '',
        download_url: file.download_url || file.downloadUrl || file.url || file.file_url || '',
      });
      continue;
    }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', `mens-health/messages/${threadId}`);
    formData.append('doc_type', 'secure_message_attachment');
    const uploaded = await uploadApi.uploadSingleFile(formData);
    uploads.push({
      name: uploaded.filename || file.name,
      file_name: uploaded.filename || file.name,
      size: uploaded.size || file.size || 0,
      file_size: uploaded.size || file.size || 0,
      type: file.type || uploaded.format || '',
      file_type: file.type || uploaded.format || '',
      url: uploaded.url,
      file_url: uploaded.url,
      download_url: uploaded.download_url || uploaded.url,
      public_id: uploaded.public_id,
    });
  }
  return uploads;
}

function InfoTile({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value || 'Not shared'}</p>
    </div>
  );
}

export default function SecureMessageConsult({
  threadId: initialThreadId,
  doctor,
  intakeData,
  paymentStatus,
  firstMessageFree,
  showProgress = true,
  onGoDashboard,
  onMessageSubmitted,
}) {
  const sourceIntake = intakeData || {};
  const assignedDoctor = {
    ...(doctor || {}),
    fee: doctor?.price || doctor?.fee || 0,
    replyTime: doctor?.waitTime || doctor?.replyTime || '',
    verified: doctor?.verified ?? true,
  };

  // TODO: check first free message eligibility
  const isFirstMessageFree = firstMessageFree ?? Boolean(
    paymentStatus?.isFirstMessageFree ||
    paymentStatus?.amount === 0 ||
    String(paymentStatus?.paymentId || '').toLowerCase().includes('free')
  );

  const [formData, setFormData] = useState({
    concernCategory: sourceIntake?.concernCategory || '',
    subject: sourceIntake?.issueTitle || '',
    detailedMessage: sourceIntake?.description || '',
    duration: sourceIntake?.duration || '',
    medication: sourceIntake?.medications || '',
    previousDiagnosis: sourceIntake?.previousDiagnosis || '',
    language: sourceIntake?.language || '',
    consent: false,
  });
  const [uploadedFiles, setUploadedFiles] = useState(normalizeFiles(sourceIntake?.files));
  const [threadStatus, setThreadStatus] = useState('Draft');
  const [threadId, setThreadId] = useState(initialThreadId || null);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field, value) => {
    if (submitted) return;
    setFormData((current) => ({ ...current, [field]: value }));
    if (!submitted) {
      setThreadStatus('Draft');
    }
  };

  const handleUpload = (event) => {
    if (submitted) return;
    // TODO: upload attachments to backend
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      setUploadedFiles((current) => [...current, ...files]);
    }
    event.target.value = '';
  };

  const removeFile = (fileToRemove) => {
    if (submitted) return;
    const targetName = getFileName(fileToRemove);
    setUploadedFiles((current) =>
      current.filter((file) => file !== fileToRemove && getFileName(file) !== targetName),
    );
  };

  const handleSubmit = async () => {
    setSubmitError('');
    if (submitted) {
      setSubmitError('Secure message already submitted. Please wait for the doctor reply.');
      return;
    }

    if (!formData.subject.trim() || !formData.detailedMessage.trim()) {
      setSubmitError('Please add a subject and detailed message before submitting.');
      return;
    }

    if (!formData.consent) {
      setSubmitError('Please confirm this is not for emergency medical help.');
      return;
    }

    if (!threadId) {
      setSubmitError('Message thread is missing. Please restart booking.');
      return;
    }

    setIsSubmitting(true);
    try {
      const uploadedDocuments = await uploadSecureMessageFiles(uploadedFiles, threadId);
      const message = await messageConsultationApi.sendMessage(threadId, {
        content: formData.detailedMessage,
        subject: formData.subject,
        message_type: uploadedDocuments.length > 0 ? 'attachment' : 'text',
        uploadedFiles: uploadedDocuments,
      });
      setUploadedFiles(uploadedDocuments);
      setThreadId(message.thread_id || threadId);
      setThreadStatus('Awaiting Doctor Reply');
      setSubmitted(true);
      setIsCompleted(true);
      onMessageSubmitted?.(message.thread_id || threadId);
    } catch (error) {
      setSubmitError(error.message || 'Unable to submit secure message.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const goToDashboard = () => {
    onGoDashboard?.();
    if (!onGoDashboard) {
      window.location.href = '/patient';
    }
  };

  const convertToConsult = (type) => {
    // TODO: convert message thread to live consultation
    window.location.href = `/${type}`;
  };

  if (isCompleted) {
    return (
      <ConsultationCompletedScreen
        consultationId={threadId}
        consultationType="message"
        doctorId={assignedDoctor?.id || assignedDoctor?.user_id}
        doctorName={assignedDoctor?.name}
        duration={0}
        reportsCount={uploadedFiles.length}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-3 py-5 sm:px-6 lg:px-8">
      {/* TODO: fetch doctor replies */}
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        {showProgress && <StepProgress />}

        <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
                  <Shield className="h-4 w-4" />
                  Private & Discreet
                </span>
                {isFirstMessageFree && (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    First Message Free
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-2xl font-bold text-slate-950 sm:text-3xl">Secure Message Consultation</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Send your concern securely and receive a doctor's reply. This is an asynchronous medical message thread, not a live chat.
              </p>
            </div>
            <div className="rounded-2xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900">
              {isFirstMessageFree
                ? 'Your first secure message is free.'
                : 'Payment completed for this message consultation.'}
            </div>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
          <main className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-950">Message details</h3>
                  <p className="mt-1 text-sm text-slate-500">Give the doctor enough context to reply safely and privately.</p>
                </div>
                <Lock className="h-5 w-5 text-teal-700" />
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-bold text-slate-700">Subject / issue title</label>
                <input
                  value={formData.subject}
                  onChange={(event) => updateField('subject', event.target.value)}
                  disabled={submitted}
                  placeholder="Brief subject for your doctor"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                />
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-bold text-slate-700">Detailed message</label>
                <textarea
                  value={formData.detailedMessage}
                  onChange={(event) => updateField('detailedMessage', event.target.value)}
                  disabled={submitted}
                  rows={7}
                  placeholder="Describe symptoms, triggers, timeline, previous treatment, and what you want help with."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                />
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">Current medication</label>
                  <textarea
                    value={formData.medication}
                    onChange={(event) => updateField('medication', event.target.value)}
                    disabled={submitted}
                    rows={3}
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">Previous diagnosis</label>
                  <textarea
                    value={formData.previousDiagnosis}
                    onChange={(event) => updateField('previousDiagnosis', event.target.value)}
                    disabled={submitted}
                    rows={3}
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                  />
                </div>
              </div>

             
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <FileText className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                  <p className="text-sm leading-6 text-amber-900">
                    Please upload only relevant medical documents. Sensitive files are stored securely.
                  </p>
                </div>
                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50">
                  <Upload className="h-4 w-4" />
                  Attach reports/documents
                  <input type="file" multiple className="sr-only" onChange={handleUpload} disabled={submitted} />
                </label>
                {uploadedFiles.length > 0 && (
                  <div className="mt-4">
                    <AttachmentActions files={uploadedFiles} allowRemove onRemove={removeFile} />
                  </div>
                )}
              </div>

              <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <input
                  type="checkbox"
                  checked={formData.consent}
                  onChange={(event) => updateField('consent', event.target.checked)}
                  disabled={submitted}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span className="text-sm font-semibold leading-6 text-slate-700">
                  I understand this is not for emergency medical help.
                </span>
              </label>

              {submitError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {submitError}
                </div>
              )}

              {submitted && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold leading-6 text-emerald-800">
                  Your secure message has been sent. You will be notified discreetly when the doctor replies.
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting || submitted}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-black text-white transition hover:bg-teal-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? 'Submitting...' : submitted ? 'Secure message submitted' : 'Submit secure message'}
              </button>
            </section>
          </main>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-950">Thread summary</h3>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{threadStatus}</span>
              </div>
              <div className="grid gap-3">
                <InfoTile label="Doctor" value={assignedDoctor?.name} />
                <InfoTile label="Concern" value={formData.concernCategory} />
                <div className="grid grid-cols-2 gap-3">
                  <InfoTile label="Duration" value={formData.duration} />
                  <InfoTile label="Language" value={formData.language} />
                </div>
                <InfoTile label="Medication" value={formData.medication} />
                <InfoTile label="Payment" value={isFirstMessageFree ? 'First message free' : 'Completed'} />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-bold text-slate-950">Message thread preview</h3>
              <div className="mt-4 space-y-3">
                <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-teal-600 px-4 py-3 text-white">
                  <p className="text-[11px] font-black uppercase tracking-wide text-teal-50">Patient message</p>
                  <p className="mt-1 text-sm leading-6">{formData.detailedMessage || 'Your message preview will appear here.'}</p>
                </div>
                <div className="max-w-[88%] rounded-2xl rounded-bl-md border border-slate-100 bg-slate-50 px-4 py-3 text-slate-700">
                  <p className="text-[11px] font-black uppercase tracking-wide text-teal-700">Doctor reply</p>
                  <p className="mt-1 text-sm leading-6">
                    {threadStatus === 'Doctor Replied'
                      ? 'Doctor reply will be shown here.'
                      : 'Doctor reply placeholder. You will be notified when the doctor responds.'}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {threadStatuses.map((status) => (
                  <span
                    key={status}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      status === threadStatus ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {status}
                  </span>
                ))}
              </div>
            </section>

          

            {submitted && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-bold text-slate-950">Next actions</h3>
                <div className="mt-4 grid gap-2">
                  <button type="button" onClick={goToDashboard} className="rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                    Go to Dashboard
                  </button>
                  <button type="button" onClick={() => convertToConsult('video')} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                    <Video className="h-4 w-4" />
                    Convert to Video Consult
                  </button>
                  <button type="button" onClick={() => convertToConsult('audio')} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                    <PhoneCall className="h-4 w-4" />
                    Convert to Audio Consult
                  </button>
                  <button type="button" onClick={() => convertToConsult('chat')} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                    <MessageCircle className="h-4 w-4" />
                    Convert to Chat Consult
                  </button>
                  <button type="button" onClick={() => { window.location.href = '/consultation/selection'; }} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                    <CalendarDays className="h-4 w-4" />
                    Book Clinic Appointment
                  </button>
                </div>
              </section>
            )}

            <section className="rounded-2xl border border-teal-100 bg-teal-50 p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                <p className="text-sm font-semibold leading-6 text-teal-900">
                  This is not a live chat. The doctor will review your message and reply later.
                </p>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
