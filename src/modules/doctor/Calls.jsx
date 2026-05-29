import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import AttachmentActions from '../../components/common/AttachmentActions';
import AudioConsultRoom from '../../components/consultation/AudioConsultRoom';
import VideoConsultRoom from '../../components/consultation/VideoConsultRoom';
import { doctorApi } from '../../apis/backendEndpoints';
import LiveWaitTime from '../../components/doctor/LiveWaitTime';
import Pagination, { usePagination } from '../../components/doctor/Pagination';

const STATUS_INFO = {
  in_waiting_room: { label: 'In Waiting Room', cls: 'bg-orange-100 text-orange-700', dot: 'bg-orange-400 animate-pulse' },
  scheduled: { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700', dot: 'bg-blue-300' },
  active: { label: 'In Progress', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-400 animate-pulse' },
};

const safeText = (value) => {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'string' && value.trim() === '') return '-';
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => safeText(item)).filter((item) => item !== '-').join(', ') || '-';
  return value.name || value.file_name || value.filename || value.label || value.title || value.value || JSON.stringify(value);
};

const DOCTOR_PROFILE = {
  id: 'doctor-pradeep',
  name: 'Dr. Pradeep Gupta',
  specialty: "Urology & Men's Reconstructive Surgery",
  verified: true,
};

const AUDIO_STATUS_INFO = {
  in_waiting_room: { label: 'Waiting', cls: 'bg-amber-100 text-amber-700' },
  provider_assigned: { label: 'Active', cls: 'bg-emerald-100 text-emerald-700' },
  scheduled: { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700' },
  awaiting_payment: { label: 'Payment pending', cls: 'bg-yellow-100 text-yellow-700' },
  created: { label: 'Requested', cls: 'bg-slate-100 text-slate-600' },
  completed: { label: 'Completed', cls: 'bg-slate-100 text-slate-600' },
};

function formatSchedule(schedule) {
  if (!schedule?.date && !schedule?.time) return 'Instant appointment';
  const dateLabel = schedule?.date
    ? new Date(schedule.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Scheduled';
  return [dateLabel, schedule?.time].filter(Boolean).join(', ');
}

function parseScheduleDateTime(schedule) {
  if (!schedule?.date || !schedule?.time) return null;

  const normalizedTime = String(schedule.time).trim();
  const timeMatch = normalizedTime.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!timeMatch) return null;

  let hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2] || 0);
  const period = timeMatch[3]?.toUpperCase();

  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;

  const scheduledAt = new Date(schedule.date);
  if (Number.isNaN(scheduledAt.getTime())) return null;
  scheduledAt.setHours(hours, minutes, 0, 0);
  return scheduledAt;
}

function isScheduledTimeReached(request) {
  if (!request?.schedule) return true;
  const scheduledAt = parseScheduleDateTime(request.schedule);
  if (!scheduledAt) return false;
  return Date.now() >= scheduledAt.getTime();
}

function getJoinAvailabilityText(request) {
  if (request.paymentStatus !== 'paid') return 'Payment pending';
  if (!request.schedule) return 'Instant join available';
  if (isScheduledTimeReached(request)) return 'Scheduled time reached';
  return `Join at ${request.schedule.time || formatSchedule(request.schedule)}`;
}

function getAudioIntake(request) {
  return {
    aliasName: request.patientName || request.patient,
    fullName: request.patientName || request.patient,
    concernCategory: request.concern,
    description: request.detail,
    age: request.age,
    language: request.language,
    duration: request.intakeData?.duration || 'Not shared',
    severity: request.intakeData?.severity || (request.urgent ? 'High' : 'Medium'),
    medications: request.intakeData?.medications || request.intakeData?.currentMedications || 'Not shared',
    allergies: request.intakeData?.allergies || 'Not shared',
    previousDiagnosis: request.intakeData?.previousDiagnosis || 'Not shared',
    uploadedReports: request.intakeData?.uploadedReports || request.intakeData?.files || [],
    ...request.intakeData,
  };
}

function canJoinAudio(request) {
  if (request.paymentStatus !== 'paid') return false;
  if (!['in_waiting_room', 'provider_assigned', 'scheduled', 'created'].includes(request.status)) return false;
  if (request.status === 'provider_assigned') return true;
  return isScheduledTimeReached(request);
}

function AudioDetailsModal({ request, onClose, onJoin }) {
  if (!request) return null;
  const intake = getAudioIntake(request);
  const status = AUDIO_STATUS_INFO[request.status] || AUDIO_STATUS_INFO.created;
  const details = [
    ['Patient', request.patient],
    ['Full name / alias', intake.useAlias ? intake.aliasName : intake.fullName || intake.aliasName],
    ['Concern', intake.concernCategory],
    ['Description', intake.description || request.detail],
    ['Age / Gender', [intake.age, intake.gender].filter(Boolean).join(' / ')],
    ['Language', intake.language],
    ['Phone', intake.phoneNumber || intake.phone],
    ['Email', intake.email],
    ['Duration', intake.duration],
    ['Severity', intake.severity],
    ['Medication', intake.medications],
    ['Allergies', intake.allergies],
    ['Previous diagnosis', intake.previousDiagnosis],
    ['Schedule', formatSchedule(request.schedule)],
    ['Payment', request.paymentStatus === 'paid' ? 'Verified' : 'Pending'],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6">
      <section className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Audio consultation</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-800">{request.patient}</h2>
            <p className="mt-1 text-sm text-slate-500">{request.concern}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.cls}`}>{status.label}</span>
        </header>

        <div className="max-h-[calc(90vh-150px)] overflow-y-auto px-5 py-4">
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
            {details.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[150px_minmax(0,1fr)] gap-3 px-3 py-2 text-sm">
                <span className="text-xs uppercase tracking-wide text-slate-500">{label}</span>
                <span className="break-words text-slate-700">{value || 'Not shared'}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-slate-100 p-3">
            <AttachmentActions files={intake.uploadedReports || []} title="Uploaded reports" compact />
          </div>
        </div>

        <footer className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onJoin(request)}
            disabled={!canJoinAudio(request)}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            Join
          </button>
        </footer>
      </section>
    </div>
  );
}

export default function DoctorCalls({ initialTab = 'All' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [calls, setCalls] = useState([]);
  const [selectedCallId, setSelectedCallId] = useState(null);
  const [notification, setNotification] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [loading, setLoading] = useState(null);
  const [reviewed, setReviewed] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [detailsRequest, setDetailsRequest] = useState(null);
  const [activeAudioRequest, setActiveAudioRequest] = useState(null);
  const [activeVideoRequest, setActiveVideoRequest] = useState(null);

  const loadCalls = () => {
    setApiLoading(true);
    setApiError('');
    doctorApi.getCalls({ type: initialTab, tab: 'all', page: 1, page_size: 100 })
      .then((data) => {
        const rows = Array.isArray(data?.requests) ? data.requests : [];
        setRequests(rows);
        setCalls(rows);
        setSelectedCallId(rows[0]?.id || null);
      })
      .catch((err) => {
        setRequests([]);
        setCalls([]);
        setApiError(err.message || 'Unable to load calls.');
      })
      .finally(() => setApiLoading(false));
  };

  useEffect(() => {
    loadCalls();
  }, [initialTab]);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [notification]);

  const modeCalls = calls.filter((call) => initialTab === 'All' || call.type === initialTab);
  const filtered = modeCalls;
  const waitingCount = modeCalls.filter((call) => call.status === 'in_waiting_room').length;
  const selectedCall = calls.find((call) => call.id === selectedCallId) || modeCalls[0] || calls[0];
  const audioRequests = useMemo(
    () => requests.filter((request) => request.type === 'Audio'),
    [requests],
  );
  const videoRequests = useMemo(
    () => requests.filter((request) => request.type === 'Video'),
    [requests],
  );
  const openAudioRequests = audioRequests.filter((request) => request.status !== 'completed');
  const openVideoRequests = videoRequests.filter((request) => request.status !== 'completed');
  const audioUpcomingCount = audioRequests.filter((request) => request.status === 'scheduled').length;
  const videoUpcomingCount = videoRequests.filter((request) => request.status === 'scheduled').length;
  const audioPagination = usePagination(audioRequests, 10);
  const videoPagination = usePagination(videoRequests, 10);
  const callsPagination = usePagination(filtered, 10);
  const startRequestId = searchParams.get('start');
  const activeRequestId = searchParams.get('active');

  const clearActiveParam = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('active');
    nextParams.delete('start');
    setSearchParams(nextParams, { replace: true });
  };

  const joinLiveRequest = async (request, mode) => {
    if (!canJoinAudio(request)) return;
    try {
      const response = await doctorApi.joinCall(request.consultationId || request.id, { role: 'doctor' });
      const updated = response?.request || response?.consultation || { ...request, status: 'provider_assigned' };
      setDetailsRequest(null);
      const activeId = updated.consultationId || updated.id || request.consultationId || request.id;
      if (activeId) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.set('tab', String(mode || initialTab).toLowerCase());
        if (mode === 'Video') {
          nextParams.delete('active');
        } else {
          nextParams.set('active', activeId);
        }
        nextParams.delete('start');
        setSearchParams(nextParams, { replace: true });
      }
      if (mode === 'Video') {
        setActiveVideoRequest(updated);
      } else {
        setActiveAudioRequest(updated);
      }
      loadCalls();
    } catch (err) {
      setNotification({ type: 'info', msg: err.message || 'Unable to join call.' });
    }
  };

  const joinAudioRequest = (request) => joinLiveRequest(request, 'Audio');
  const joinVideoRequest = (request) => joinLiveRequest(request, 'Video');

  useEffect(() => {
    const restoreRequestId = activeRequestId || startRequestId;
    if (!restoreRequestId) return;
    if (initialTab !== 'Audio' && initialTab !== 'Video') return;
    if (initialTab === 'Video') {
      clearActiveParam();
      return;
    }
    if ((initialTab === 'Audio' && activeAudioRequest) || (initialTab === 'Video' && activeVideoRequest)) return;

    const sourceRequests = initialTab === 'Audio' ? audioRequests : videoRequests;
    const request = sourceRequests.find((item) => item.id === restoreRequestId || item.consultationId === restoreRequestId);
    if (!request || !canJoinAudio(request)) return;

    joinLiveRequest(request, initialTab);
  }, [
    activeRequestId,
    activeAudioRequest,
    activeVideoRequest,
    audioRequests,
    initialTab,
    searchParams,
    setSearchParams,
    startRequestId,
    videoRequests,
  ]);

  const displayPatientName = useMemo(() => {
    if (selectedCall?.patientName) return selectedCall.patientName;
    return safeText(selectedCall?.patient);
  }, [selectedCall]);

  const handleAnswerNowClick = (call) => {
    setConfirmModal({
      type: 'answer',
      call,
      title: 'Answer Call',
      message: `${call.type} call from ${call.patient} regarding ${call.concern}`,
    });
  };

  const confirmAction = async () => {
    if (!confirmModal) return;
    setLoading(confirmModal.type);

    await new Promise((resolve) => setTimeout(resolve, 1200));

    const { type, call } = confirmModal;
    if (type === 'answer') {
      setCalls((prev) => prev.map((item) => (item.id === call.id ? { ...item, status: 'active' } : item)));
      setNotification({
        type: 'success',
        msg: `Connected with ${call.patient}. Call active.`,
      });
    }

    setConfirmModal(null);
    setLoading(null);
  };

  if (initialTab === 'Audio' && activeAudioRequest) {
    const intake = getAudioIntake(activeAudioRequest);
    return (
      <AudioConsultRoom
        role="doctor"
        doctor={{
          id: activeAudioRequest.doctorId || DOCTOR_PROFILE.id,
          name: activeAudioRequest.doctorName || DOCTOR_PROFILE.name,
          specialty: activeAudioRequest.doctorSpecialty || DOCTOR_PROFILE.specialty,
          verified: true,
        }}
        intakeData={intake}
        consultationId={activeAudioRequest.consultationId || activeAudioRequest.id}
        backLabel="Back to audio queue"
        onBack={() => {
          setActiveAudioRequest(null);
          clearActiveParam();
        }}
        onConsultationComplete={() => {
          doctorApi.endCall(activeAudioRequest.consultationId || activeAudioRequest.id, { status: 'completed' }).catch(() => {});
          setActiveAudioRequest(null);
          clearActiveParam();
          loadCalls();
        }}
      />
    );
  }

  if (initialTab === 'Video' && activeVideoRequest) {
    const intake = getAudioIntake(activeVideoRequest);
    return (
      <VideoConsultRoom
        role="doctor"
        doctor={{
          id: activeVideoRequest.doctorId || DOCTOR_PROFILE.id,
          name: activeVideoRequest.doctorName || DOCTOR_PROFILE.name,
          specialty: activeVideoRequest.doctorSpecialty || DOCTOR_PROFILE.specialty,
          status: 'Available',
        }}
        intakeData={intake}
        consultationId={activeVideoRequest.consultationId || activeVideoRequest.id}
        backLabel="Back to video queue"
        onBack={() => {
          setActiveVideoRequest(null);
          clearActiveParam();
        }}
        onConsultationComplete={() => {
          doctorApi.endCall(activeVideoRequest.consultationId || activeVideoRequest.id, { status: 'completed' }).catch(() => {});
          setActiveVideoRequest(null);
          clearActiveParam();
          loadCalls();
        }}
      />
    );
  }

  if (initialTab === 'Audio') {
    const waitingAudioCount = openAudioRequests.filter((request) => request.status === 'in_waiting_room').length;
    const activeAudioCount = openAudioRequests.filter((request) => request.status === 'provider_assigned').length;
    const paidAudioCount = audioRequests.filter((request) => request.paymentStatus === 'paid').length;

    return (
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-lg font-bold text-slate-800 sm:text-xl">Audio Consultations</h1>
            <p className="text-sm text-slate-500 sm:text-base">
              {apiLoading ? 'Loading' : audioUpcomingCount} upcoming call{audioUpcomingCount !== 1 ? 's' : ''} today
            </p>
          </div>
        </div>

        {apiError && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{apiError}</div>}

        <div className="grid gap-3 sm:grid-cols-4">
          {[
            ['All Audio', audioRequests.length, 'border-slate-200 bg-white text-slate-700'],
            ['Waiting', waitingAudioCount, 'border-amber-200 bg-amber-50 text-amber-700'],
            ['Active', activeAudioCount, 'border-emerald-200 bg-emerald-50 text-emerald-700'],
            ['Payment Verified', paidAudioCount, 'border-blue-200 bg-blue-50 text-blue-700'],
          ].map(([label, value, cls]) => (
            <div key={label} className={`rounded-xl border px-4 py-3 ${cls}`}>
              <p className="text-2xl font-black">{value}</p>
              <p className="mt-1 text-sm font-semibold">{label}</p>
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-4">
            <h2 className="text-base font-bold text-slate-800">Live audio appointment queue</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {['Patient', 'Concern', 'Status', 'Schedule time', 'Payment', 'Action'].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audioPagination.paginatedItems.map((request) => {
                  const status = AUDIO_STATUS_INFO[request.status] || AUDIO_STATUS_INFO.created;
                  const joinable = canJoinAudio(request);
                  const patientDisplay = request.patientName || request.patient;
                  return (
                    <tr key={request.id} className="transition hover:bg-slate-50">
                      <td className="px-4 py-4">
                        <p className="font-bold text-slate-800">{patientDisplay}</p>
                        <LiveWaitTime createdAt={request.createdAt} />
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-slate-700">{request.concern}</td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${status.cls}`}>{status.label}</span>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">
                        <p>{formatSchedule(request.schedule)}</p>
                        <p className="text-xs text-slate-400">{getJoinAvailabilityText(request)}</p>
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold">
                        <span className={request.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'}>
                          {request.paymentStatus === 'paid' ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailsRequest(request)}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => joinAudioRequest(request)}
                            disabled={!joinable}
                            title={getJoinAvailabilityText(request)}
                            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                          >
                            Join
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {audioRequests.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm font-medium text-slate-500">
                      No audio consultations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination {...audioPagination} onPageChange={audioPagination.setPage} />
        </div>

        <AudioDetailsModal
          request={detailsRequest}
          onClose={() => setDetailsRequest(null)}
          onJoin={joinAudioRequest}
        />
      </div>
    );
  }

  if (initialTab === 'Video') {
    const waitingVideoCount = openVideoRequests.filter((request) => request.status === 'in_waiting_room').length;
    const activeVideoCount = openVideoRequests.filter((request) => request.status === 'provider_assigned').length;
    const paidVideoCount = videoRequests.filter((request) => request.paymentStatus === 'paid').length;

    return (
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-lg font-bold text-slate-800 sm:text-xl">Video Consultations</h1>
            <p className="text-sm text-slate-500 sm:text-base">
              {apiLoading ? 'Loading' : videoUpcomingCount} upcoming call{videoUpcomingCount !== 1 ? 's' : ''} today
            </p>
          </div>
        </div>

        {apiError && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{apiError}</div>}

        <div className="grid gap-3 sm:grid-cols-4">
          {[
            ['All Video', videoRequests.length, 'border-slate-200 bg-white text-slate-700'],
            ['Waiting', waitingVideoCount, 'border-amber-200 bg-amber-50 text-amber-700'],
            ['Active', activeVideoCount, 'border-emerald-200 bg-emerald-50 text-emerald-700'],
            ['Payment Verified', paidVideoCount, 'border-blue-200 bg-blue-50 text-blue-700'],
          ].map(([label, value, cls]) => (
            <div key={label} className={`rounded-xl border px-4 py-3 ${cls}`}>
              <p className="text-2xl font-black">{value}</p>
              <p className="mt-1 text-sm font-semibold">{label}</p>
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-4">
            <h2 className="text-base font-bold text-slate-800">Live video appointment queue</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {['Patient', 'Concern', 'Status', 'Schedule / Payment', 'Actions'].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {videoPagination.paginatedItems.map((request) => {
                  const status = AUDIO_STATUS_INFO[request.status] || AUDIO_STATUS_INFO.created;
                  const joinable = canJoinAudio(request);
                  const patientDisplay = request.patientName || request.patient;
                  return (
                    <tr key={request.id} className="transition hover:bg-slate-50">
                      <td className="px-4 py-4">
                        <p className="font-bold text-slate-800">{patientDisplay}</p>
                        <LiveWaitTime createdAt={request.createdAt} />
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-slate-700">{request.concern}</td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${status.cls}`}>{status.label}</span>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">
                        <p>{formatSchedule(request.schedule)}</p>
                        <p>{request.paymentStatus === 'paid' ? 'Payment verified' : 'Payment pending'}</p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailsRequest(request)}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => joinVideoRequest(request)}
                            disabled={!joinable}
                            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                          >
                            Join
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {videoRequests.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm font-medium text-slate-500">
                      No video consultations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination {...videoPagination} onPageChange={videoPagination.setPage} />
        </div>

        <AudioDetailsModal
          request={detailsRequest}
          onClose={() => setDetailsRequest(null)}
          onJoin={joinVideoRequest}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {notification && (
        <div className={`px-4 py-3 rounded-lg text-sm font-medium fixed top-4 right-4 z-40 max-w-sm ${notification.type === 'success'
          ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
          : 'bg-blue-100 text-blue-700 border border-blue-200'
          }`}
        >
          {notification.msg}
        </div>
      )}

      {confirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <span className="text-xl">Call</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">{confirmModal.title}</h2>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-slate-700">{confirmModal.message}</p>
              <p className="text-sm text-slate-600 mt-2 font-medium">Fee: Rs {confirmModal.call?.fee}</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction}
                disabled={loading === confirmModal.type}
                className="flex-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors disabled:opacity-50"
              >
                {loading === confirmModal.type ? 'Connecting...' : 'Answer Call'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-800">{initialTab === 'All' ? 'Audio & Video Calls' : `${initialTab} Consultations`}</h1>
        <p className="text-slate-500 text-sm sm:text-base">
          {waitingCount > 0 && <span className="text-orange-600 font-semibold">{waitingCount} patient{waitingCount > 1 ? 's' : ''} in waiting room · </span>}
          {modeCalls.filter((call) => call.status === 'scheduled').length} upcoming call{modeCalls.filter((call) => call.status === 'scheduled').length !== 1 ? 's' : ''} today
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-base">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    {['Type', 'Patient', 'Concern', 'Scheduled', 'Fee', 'Status', 'Action'].map((heading) => (
                      <th key={heading} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {callsPagination.paginatedItems.map((call) => {
                    const status = STATUS_INFO[call.status];
                    const patientDisplay = call.patientName || call.patient;
                    return (
                      <tr
                        key={call.id}
                        onClick={() => setSelectedCallId(call.id)}
                        className={`cursor-pointer transition-colors hover:bg-slate-50/60 ${
                          selectedCall?.id === call.id
                            ? 'bg-emerald-50/70 ring-1 ring-inset ring-emerald-200'
                            : call.status === 'in_waiting_room'
                              ? 'bg-orange-50/30'
                              : ''
                        }`}
                      >
                        <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                          <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[call.type]}`}>{call.type}</span>
                        </td>
                        <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                          <span className="text-base font-medium text-slate-800">{patientDisplay}</span>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-slate-600">{call.concern}</td>
                        <td className="px-4 py-3.5 text-sm text-slate-500 whitespace-nowrap">{call.scheduledAt}</td>
                        <td className="px-4 py-3.5 text-base font-semibold text-slate-800 whitespace-nowrap">Rs {call.fee}</td>
                        <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                            <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${status.cls}`}>{status.label}</span>
                          </div>
                        </td>
                        <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                          {call.status === 'in_waiting_room' ? (
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelectedCallId(call.id);
                                handleAnswerNowClick(call);
                              }}
                              className="text-sm bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap"
                            >
                              Answer Now
                            </button>
                          ) : call.status === 'scheduled' ? (
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelectedCallId(call.id);
                                handleAnswerNowClick(call);
                              }}
                              className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap"
                            >
                              Join at {call.scheduledAt}
                            </button>
                          ) : call.status === 'active' ? (
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelectedCallId(call.id);
                              }}
                              className="text-sm bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap"
                            >
                              Rejoin
                            </button>
                          ) : (
                            <span className="text-sm text-slate-400 font-medium whitespace-nowrap">View</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination {...callsPagination} onPageChange={callsPagination.setPage} />
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-4 max-h-[78vh] overflow-y-auto space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-800">Appointment Details</h2>
              <p className="text-xs text-slate-500 mt-1">Updates when you select a consultation from the list.</p>
            </div>
            <button
              onClick={() => setSelectedCallId(modeCalls[0]?.id || calls[0]?.id)}
              className="text-xs text-emerald-700 border border-emerald-200 hover:bg-emerald-50 px-2.5 py-1 rounded-md"
            >
              Reset
            </button>
          </div>

          <section className="border border-slate-200 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Patient Details</h3>
            <div className="space-y-1.5 text-sm">
              <p><span className="text-slate-500">Name:</span> <span className="text-slate-800 font-medium">{displayPatientName}</span></p>
              <p><span className="text-slate-500">Alias:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.patient)}</span></p>
              <p><span className="text-slate-500">Age:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.age)}</span></p>
              <p><span className="text-slate-500">DOB:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.dob)}</span></p>
              <p><span className="text-slate-500">Gender:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.gender)}</span></p>
              <p><span className="text-slate-500">Language:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.language)}</span></p>
            </div>
          </section>

          <section className="border border-slate-200 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Consultation Details</h3>
            <div className="space-y-1.5 text-sm">
              <p><span className="text-slate-500">Mode:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.type)}</span></p>
              <p><span className="text-slate-500">Category:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.concern)}</span></p>
              <p><span className="text-slate-500">Title:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.title)}</span></p>
              <p><span className="text-slate-500">Description:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.description)}</span></p>
              <p><span className="text-slate-500">Duration:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.duration)}</span></p>
              <p><span className="text-slate-500">Severity:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.severity)}</span></p>
              <p><span className="text-slate-500">Medications:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.medications)}</span></p>
              <p><span className="text-slate-500">Previous Diagnosis:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.previousDiagnosis)}</span></p>
              <p><span className="text-slate-500">Scheduled:</span> <span className="text-slate-800 font-medium">{safeText(selectedCall?.scheduledAt)}</span></p>
            </div>
          </section>

          <section className="border border-slate-200 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Uploaded Files</h3>
            <AttachmentActions files={selectedCall?.uploads || []} emptyText="No files uploaded" compact />
          </section>

          <section className="border border-slate-200 rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-700">Doctor Review</h3>
              <button
                onClick={() => setReviewed((prev) => !prev)}
                className={`text-xs px-2.5 py-1 rounded ${reviewed ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}
              >
                {reviewed ? 'Reviewed' : 'Mark as Reviewed'}
              </button>
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Doctor Notes</label>
              <textarea
                value={doctorNotes}
                onChange={(event) => setDoctorNotes(event.target.value)}
                rows={4}
                placeholder="Add notes for this appointment..."
                className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
