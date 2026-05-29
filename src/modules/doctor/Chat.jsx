import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MessageSquare,
  RefreshCw,
  X,
} from 'lucide-react';
import ChatConsultRoom from '../../components/consultation/ChatConsultRoom';
import AttachmentActions from '../../components/common/AttachmentActions';
import { doctorApi } from '../../apis/backendEndpoints';
import { formatRequestTime } from '../../services/doctorConsultationStore';
import LiveWaitTime from '../../components/doctor/LiveWaitTime';
import Pagination, { usePagination } from '../../components/doctor/Pagination';

const STATUS_INFO = {
  in_waiting_room: { label: 'Waiting', cls: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  provider_assigned: { label: 'Active', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  scheduled: { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
  awaiting_payment: { label: 'Scheduled', cls: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-500' },
  created: { label: 'Requested', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  completed: { label: 'Completed', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
};
function formatSchedule(schedule) {
  if (!schedule?.date && !schedule?.time) return 'Instant appointment';

  const dateLabel = schedule?.date
    ? new Date(schedule.date).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })
    : 'Scheduled';

  return [dateLabel, schedule?.time].filter(Boolean).join(', ');
}

function getAppointmentKind(request) {
  return request.schedule ? 'Scheduled' : 'Instant';
}

function buildIntakeData(request) {
  return {
    aliasName: request.patientName || request.patient,
    fullName: request.patientName || request.patient,
    concernCategory: request.concern,
    description: request.detail,
    age: request.age,
    language: request.language,
    severity: request.urgent ? 'High' : 'Normal',
    duration: request.intakeData?.duration || 'Not shared',
    medications: request.intakeData?.medications || 'Not shared',
    uploadedReports: request.intakeData?.uploadedReports || request.intakeData?.files || [],
    ...request.intakeData,
  };
}

function buildPaymentData(request) {
  return {
    ...(request.paymentData || {}),
    status: request.paymentStatus === 'paid' ? 'success' : request.paymentStatus,
    payment: {
      payment_status: request.paymentStatus === 'paid' ? 'success' : request.paymentStatus,
      assigned_doctor: {
        id: request.doctorId,
        name: request.doctorName,
        specialty: request.doctorSpecialty,
      },
    },
  };
}

function ChatConsultationMetrics({ instantCount, scheduledCount, waitingCount }) {
  const items = [
    { label: 'Instant', value: instantCount, tone: 'bg-emerald-50 text-emerald-700', icon: RefreshCw },
    { label: 'Scheduled', value: scheduledCount, tone: 'bg-blue-50 text-blue-700', icon: Calendar },
    { label: 'Waiting to join', value: waitingCount, tone: 'bg-amber-50 text-amber-700', icon: Clock },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className={`rounded-xl px-3 py-2 ${item.tone}`}>
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4" />
              <span className="text-xs font-black uppercase tracking-wide">{item.label}</span>
            </div>
            <p className="mt-1 text-2xl font-black">{item.value}</p>
          </div>
        );
      })}
    </div>
  );
}

function IntakeField({ label, value }) {
  const displayValue = formatDisplayValue(value);
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs font-normal uppercase tracking-wide text-slate-600">{label}</p>
      <p className="mt-1 break-words text-sm font-normal text-slate-700">{displayValue || 'Not shared'}</p>
    </div>
  );
}

function formatDisplayValue(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value !== 'object') return String(value);
  if (Array.isArray(value)) return value.map((item) => formatDisplayValue(item)).filter(Boolean).join(', ');
  return value.name || value.file_name || value.filename || value.label || value.title || value.value || JSON.stringify(value);
}

function PatientUploadedData({ request }) {
  const intake = buildIntakeData(request);
  const reports = intake.uploadedReports || intake.files || [];
  const details = [
    ['Name', intake.useAlias ? intake.aliasName : intake.fullName || intake.aliasName],
    ['Patient code', request.patient],
    ['Age / Gender', [intake.age, intake.gender].filter(Boolean).join(' / ')],
    ['Phone', intake.phoneNumber || intake.phone],
    ['Email', intake.email],
    ['Language', intake.language],
    ['Duration', intake.duration],
    ['Severity', intake.severity],
    ['Medication', intake.medications],
    ['Allergies', intake.allergies],
    ['Previous diagnosis', intake.previousDiagnosis],
    ['Alias mode', intake.useAlias ? `Yes (${intake.aliasName || 'alias not shared'})` : 'No'],
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3">
        <p className="text-xs font-normal uppercase tracking-wide text-slate-600">Patient details</p>
        <h3 className="mt-1 text-lg font-normal text-slate-700">{intake.concernCategory || request.concern}</h3>
      </div>
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-100">
        {details.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[130px_minmax(0,1fr)] gap-3 px-3 py-2 text-sm">
            <span className="text-[11px] font-normal uppercase tracking-wide text-slate-600">{label}</span>
            <span className="break-words font-normal text-slate-700">{formatDisplayValue(value) || 'Not shared'}</span>
          </div>
        ))}
        <div className="grid grid-cols-[130px_minmax(0,1fr)] gap-3 px-3 py-2 text-sm">
          <span className="text-[11px] font-normal uppercase tracking-wide text-slate-600">Description</span>
          <span className="break-words font-normal leading-5 text-slate-700">{intake.description || request.detail || 'No extra details shared.'}</span>
        </div>
      </div>
      <div className="mt-3">
        <AttachmentActions files={reports} title="Uploaded reports" compact />
      </div>
    </div>
  );
}

function canOpenChat(request) {
  return request.paymentStatus === 'paid' && ['in_waiting_room', 'provider_assigned', 'scheduled'].includes(request.status);
}

function AppointmentCard({ request, selected, onView, onJoin }) {
  const status = STATUS_INFO[request.status] || STATUS_INFO.created;
  const isJoinable = canOpenChat(request);
  const appointmentKind = getAppointmentKind(request);
  const patientDisplay = request.patientName || request.patient;

  return (
    <article
      onClick={() => onView(request)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onView(request);
        }
      }}
      className={`w-full border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${
        selected ? 'bg-emerald-50 ring-1 ring-inset ring-emerald-200' : 'bg-white'
      }`}
    >
      <div className="grid gap-2 xl:grid-cols-6 xl:items-center">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-800">{patientDisplay}</p>
          <LiveWaitTime createdAt={request.createdAt} />
        </div>

        <div className="min-w-0">
          <p className="mb-1 text-[10px] font-black uppercase tracking-wide text-slate-400 xl:hidden">Concern</p>
          <p className="truncate text-sm font-semibold text-slate-700">{request.concern}</p>
        </div>

        <div>
          <p className="mb-1 text-[10px] font-black uppercase tracking-wide text-slate-400 xl:hidden">Status</p>
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${status.cls}`}>
            {status.label}
          </span>
        </div>

        <div>
          <p className="mb-1 text-[10px] font-black uppercase tracking-wide text-slate-400 xl:hidden">Type</p>
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${
            appointmentKind === 'Scheduled' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'
          }`}>
            {appointmentKind}
          </span>
        </div>

        <div className="grid gap-1 text-xs font-semibold text-slate-500">
          <p className="mb-1 text-[10px] font-black uppercase tracking-wide text-slate-400 xl:hidden">Schedule / payment</p>
          <span className="min-w-0">
            <span className="truncate">{formatSchedule(request.schedule)}</span>
          </span>
          <span className="min-w-0">
            <span className="truncate">{request.paymentStatus === 'paid' ? 'Payment verified' : 'Payment pending'}</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-2 xl:justify-end">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onView(request);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            View details
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              if (isJoinable) onJoin(request);
            }}
            disabled={!isJoinable}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            Join chat
          </button>
        </div>
      </div>
    </article>
  );
}

function PatientDetailsModal({ request, onClose, onJoin }) {
  if (!request) return null;

  const status = STATUS_INFO[request.status] || STATUS_INFO.created;
  const isJoinable = canOpenChat(request);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6">
      <section className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <style>{`
          .patient-details-modal .font-bold,
          .patient-details-modal .font-semibold,
          .patient-details-modal .font-black {
            font-weight: 400 !important;
          }
          .patient-details-modal p,
          .patient-details-modal span,
          .patient-details-modal h3 {
            color: rgb(51 65 85) !important;
          }
        `}</style>
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs font-normal uppercase tracking-wide text-slate-600">Patient request</p>
            <h2 className="mt-1 text-xl font-normal text-slate-700">{request.patientName || request.patient}</h2>
            <p className="mt-1 text-sm font-normal text-slate-700">{request.concern}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-normal ${status.cls}`}>
              {status.label}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              aria-label="Close patient details"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="patient-details-modal max-h-[calc(90vh-150px)] overflow-y-auto px-5 py-4">
          <div className="mb-3 grid gap-2 sm:grid-cols-4">
            <IntakeField label="Schedule" value={formatSchedule(request.schedule)} />
            <IntakeField label="Payment" value={request.paymentStatus === 'paid' ? 'Verified' : 'Pending'} />
            <IntakeField label="Age" value={request.age} />
            <IntakeField label="Language" value={request.language} />
          </div>
          <PatientUploadedData request={request} />
        </div>

        <footer className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-normal text-slate-700 transition hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onJoin(request)}
            disabled={!isJoinable}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-normal text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            Join chat
          </button>
        </footer>
      </section>
    </div>
  );
}
export default function DoctorChat() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [activeChatRequestId, setActiveChatRequestId] = useState(null);
  const [activeChatRequest, setActiveChatRequest] = useState(null);
  const [activeTab, setActiveTab] = useState('open');

  const loadChatConsultations = () => {
    setLoading(true);
    setError('');
    doctorApi.getChatConsultations({ tab: 'all', page: 1, page_size: 100 })
      .then((data) => {
        setRequests(Array.isArray(data?.requests) ? data.requests : []);
        setMetrics(data?.metrics || {});
      })
      .catch((err) => {
        setRequests([]);
        setMetrics({});
        setError(err.message || 'Unable to load chat consultations.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadChatConsultations();
  }, []);

  const chatRequests = useMemo(
    () => requests.filter((request) => request.type === 'Chat'),
    [requests],
  );

  const openRequests = useMemo(
    () => chatRequests.filter((request) => request.status !== 'completed'),
    [chatRequests],
  );

  const completedRequests = useMemo(
    () => chatRequests.filter((request) => request.status === 'completed'),
    [chatRequests],
  );

  const filteredRequests = activeTab === 'history' ? completedRequests : openRequests;
  const queuePagination = usePagination(filteredRequests, 10);
  const selectedRequest = chatRequests.find((request) => request.id === selectedRequestId) || null;
  const activeListedChatRequest = chatRequests.find((request) => request.id === activeChatRequestId) || null;
  const currentActiveChatRequest = activeChatRequest || activeListedChatRequest;
  const startRequestId = searchParams.get('start');
  const activeRequestId = searchParams.get('active');

  const clearActiveParam = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('active');
    nextParams.delete('start');
    setSearchParams(nextParams, { replace: true });
  };

  const waitingCount = metrics.waitingCount ?? openRequests.filter((request) => request.status === 'in_waiting_room').length;
  const scheduledCount = metrics.scheduledCount ?? openRequests.filter((request) => request.status === 'scheduled').length;
  const instantCount = metrics.instantCount ?? openRequests.filter((request) => !request.schedule).length;

  const viewRequest = (request) => {
    setSelectedRequestId(request.id);
  };

  const closeDetails = () => {
    setSelectedRequestId(null);
  };

  const joinRequest = async (request) => {
    try {
      const response = await doctorApi.joinChatConsultation(request.consultationId || request.id, { role: 'doctor' });
      const updated = {
        ...request,
        ...(response?.request || {}),
        status: response?.request?.status || request.status || 'provider_assigned',
        consultationId:
          response?.status?.consultation_id ||
          response?.join?.consultation_id ||
          response?.session?.consultation_id ||
          response?.request?.consultationId ||
          request.consultationId ||
          request.id,
        roomId:
          response?.status?.room_id ||
          response?.join?.room_id ||
          response?.session?.room_id ||
          response?.request?.roomId ||
          request.roomId,
        chatRoomId:
          response?.status?.chat_room_id ||
          response?.join?.chat_room_id ||
          response?.session?.chat_room_id ||
          response?.request?.chatRoomId ||
          request.chatRoomId,
        patientJoined: response?.status?.patient_joined ?? response?.join?.patient_joined ?? request.patientJoined,
        doctorJoined: response?.status?.doctor_joined ?? response?.join?.doctor_joined ?? true,
        startedAt: response?.status?.started_at || response?.join?.started_at || request.startedAt,
      };
      setRequests((prev) => prev.map((item) => (
        item.id === request.id || item.consultationId === request.consultationId
          ? { ...item, ...updated }
          : item
      )));
      setActiveChatRequest(updated);
      setActiveChatRequestId(updated.id || request.id);
      const activeId = updated.consultationId || updated.id || request.consultationId || request.id;
      if (activeId) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.set('tab', 'chat');
        nextParams.set('active', activeId);
        nextParams.delete('start');
        setSearchParams(nextParams, { replace: true });
      }
      loadChatConsultations();
    } catch (err) {
      setError(err.message || 'Unable to join chat consultation.');
    }
  };
  useEffect(() => {
    const restoreRequestId = activeRequestId || startRequestId;
    if (!restoreRequestId || activeChatRequestId) return;
    const request = chatRequests.find((item) => item.id === restoreRequestId || item.consultationId === restoreRequestId);
    if (!request || request.paymentStatus !== 'paid' || request.status === 'completed') return;
    joinRequest(request);
  }, [activeChatRequestId, activeRequestId, chatRequests, searchParams, setSearchParams, startRequestId]);

  const handleConsultationComplete = async (duration) => {
    if (!currentActiveChatRequest) return;
    await doctorApi.endChatConsultation(currentActiveChatRequest.consultationId || currentActiveChatRequest.id, { duration }).catch(() => {});
    setActiveChatRequestId(null);
    setActiveChatRequest(null);
    clearActiveParam();
    setActiveTab('history');
    loadChatConsultations();
  };

  if (currentActiveChatRequest) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            loadChatConsultations();
            setActiveChatRequestId(null);
            setActiveChatRequest(null);
            clearActiveParam();
          }}
          className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        >
          Back to chat appointments
        </button>
        <ChatConsultRoom
          consultationId={currentActiveChatRequest.consultationId || currentActiveChatRequest.id}
          doctor={{
            id: currentActiveChatRequest.doctorId,
            name: currentActiveChatRequest.doctorName,
            specialty: currentActiveChatRequest.doctorSpecialty,
            verified: true,
          }}
          intakeData={buildIntakeData(currentActiveChatRequest)}
          paymentData={buildPaymentData(currentActiveChatRequest)}
          viewerRole="doctor"
          initiallyCompleted={currentActiveChatRequest.status === 'completed'}
          ignoreStoredCompleted={currentActiveChatRequest.status !== 'completed'}
          onBack={null}
          onBackHome={() => {
            setActiveChatRequestId(null);
            setActiveChatRequest(null);
            clearActiveParam();
          }}
          onConsultationComplete={handleConsultationComplete}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Chat Consultations</h1>
          <p className="text-sm text-slate-500">
            Real-time chat queue with patient intake, uploads, payment, and room status.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('open')}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
              activeTab === 'open' ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Open {openRequests.length}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
              activeTab === 'history' ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            History {completedRequests.length}
          </button>
        </div>
      </div>

      <ChatConsultationMetrics
        instantCount={instantCount}
        scheduledCount={scheduledCount}
        waitingCount={waitingCount}
      />

      {error && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}

      <div className="grid gap-4 lg:grid-cols-1">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
            <p className="text-sm font-bold text-slate-700">
              {activeTab === 'history' ? 'Completed chat appointments' : 'Live appointment queue'}
            </p>
          </div>

          {filteredRequests.length > 0 && (
            <div className="hidden border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-[10px] font-black uppercase tracking-wide text-slate-400 xl:grid xl:grid-cols-6 xl:gap-2">
              <span>Patient</span>
              <span>Concern</span>
              <span>Status</span>
              <span>Type</span>
              <span>Schedule / payment</span>
              <span className="text-right">Actions</span>
            </div>
          )}

          <div className="max-h-[680px] overflow-y-auto">
            {loading ? (
              <div className="px-6 py-14 text-center text-slate-400">
                <p className="text-sm font-semibold">Loading chat consultations...</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="px-6 py-14 text-center text-slate-400">
                <MessageSquare className="mx-auto mb-3 h-10 w-10 opacity-40" />
                <p className="text-sm font-semibold">No chat appointments here</p>
              </div>
            ) : (
              queuePagination.paginatedItems.map((request) => (
                <AppointmentCard
                  key={request.id}
                  request={request}
                  selected={request.id === selectedRequestId}
                  onView={viewRequest}
                  onJoin={joinRequest}
                />
              ))
            )}
          </div>
          <Pagination {...queuePagination} onPageChange={queuePagination.setPage} />
        </section>

      </div>

      <PatientDetailsModal
        request={selectedRequest}
        onClose={closeDetails}
        onJoin={joinRequest}
      />
    </div>
  );
}
