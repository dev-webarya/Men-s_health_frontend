import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import { doctorApi } from '../../apis/backendEndpoints';
import { formatRequestTime } from '../../services/doctorConsultationStore';
import Pagination, { usePagination } from '../../components/doctor/Pagination';

const STATUS_INFO = {
  created: { label: 'Pending', cls: 'bg-yellow-100 text-yellow-700' },
  awaiting_payment: { label: 'Pending', cls: 'bg-yellow-100 text-yellow-700' },
  scheduled: { label: 'Accepted', cls: 'bg-blue-100 text-blue-700' },
  in_waiting_room: { label: 'Accepted', cls: 'bg-emerald-100 text-emerald-700' },
  provider_assigned: { label: 'Accepted', cls: 'bg-blue-100 text-blue-700' },
  declined: { label: 'Rejected', cls: 'bg-red-100 text-red-700' },
  expired: { label: 'Expired', cls: 'bg-slate-100 text-slate-600' },
  completed: { label: 'Accepted', cls: 'bg-slate-100 text-slate-600' },
};

const TYPE_FILTERS = ['All', 'Video', 'Audio', 'Chat'];
const ACTIONABLE_STATUSES = new Set(['created', 'awaiting_payment']);
const STARTABLE_STATUSES = new Set(['scheduled', 'in_waiting_room', 'provider_assigned']);

const INTAKE_FIELD_LABELS = [
  ['fullName', 'Full name'],
  ['aliasName', 'Alias name'],
  ['useAlias', 'Alias mode'],
  ['age', 'Age'],
  ['gender', 'Gender'],
  ['dob', 'Date of birth'],
  ['language', 'Language'],
  ['phoneNumber', 'Phone'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['concernCategory', 'Concern category'],
  ['issueTitle', 'Issue title'],
  ['description', 'Description'],
  ['duration', 'Duration'],
  ['severity', 'Severity'],
  ['medications', 'Current medications'],
  ['medication', 'Current medications'],
  ['allergies', 'Known allergies'],
  ['previousDiagnosis', 'Previous diagnosis'],
];

function displayValue(value) {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '';
  if (value && typeof value === 'object') return JSON.stringify(value);
  return value || '';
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

function isStartTimeReached(request) {
  if (!request?.schedule) return true;
  const scheduledAt = parseScheduleDateTime(request.schedule);
  if (!scheduledAt) return false;
  return Date.now() >= scheduledAt.getTime();
}

function getStartAvailability(request) {
  if (request.paymentStatus !== 'paid') {
    return { enabled: false, label: 'Payment pending' };
  }
  if (!request.schedule) {
    return { enabled: true, label: 'Start Consultation' };
  }
  if (isStartTimeReached(request)) {
    return { enabled: true, label: 'Start Consultation' };
  }
  return { enabled: false, label: `Start at ${request.schedule.time || 'scheduled time'}` };
}

function RequestDetailsModal({ request, onClose }) {
  if (!request) return null;

  const intake = request.intakeData || {};
  const files = Array.from(intake.files || []);
  const seenFields = new Set(INTAKE_FIELD_LABELS.map(([key]) => key));
  const extraFields = Object.entries(intake)
    .filter(([key, value]) => key !== 'files' && !seenFields.has(key) && displayValue(value))
    .map(([key, value]) => [key.replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase()), displayValue(value)]);

  const patientRows = [
    ['Patient code', request.patient],
    ['Patient name', request.patientName],
    ['Consultation type', request.type],
    ['Concern', request.concern],
    ['Summary', request.detail],
    ['Age', request.age],
    ['Language', request.language],
    ['Status', STATUS_INFO[request.status]?.label || request.status],
    ['Payment', request.paymentStatus],
    ['Fee', `Rs ${request.fee || 0}`],
    ['Requested', formatRequestTime(request.createdAt)],
    ['Doctor', request.doctorName],
    ['Specialty', request.doctorSpecialty],
  ].filter(([, value]) => displayValue(value));

  const intakeRows = [
    ...INTAKE_FIELD_LABELS
      .map(([key, label]) => [label, displayValue(intake[key])])
      .filter(([, value]) => value),
    ...extraFields,
  ];
  const renderRows = (rows) => (
    <div className="divide-y divide-slate-100">
      {rows.map(([label, value]) => (
        <div key={label} className="px-4 py-3 text-sm sm:flex sm:items-start sm:gap-5">
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400 sm:w-44 sm:shrink-0">
            {label}
          </span>
          <span className="mt-1 block min-w-0 whitespace-pre-wrap break-words leading-6 text-slate-700 sm:mt-0">
            {value}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[88vh] w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Patient request details</h2>
            <p className="text-sm text-slate-500">{request.patientName || request.patient} · {request.concern}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        <div className="max-h-[72vh] space-y-4 overflow-y-auto overflow-x-hidden p-5">
          <section className="rounded-lg border border-slate-200">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-800">Request summary</h3>
            </div>
            {renderRows(patientRows)}
          </section>

          <section className="rounded-lg border border-slate-200">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-800">Patient intake</h3>
            </div>
            {intakeRows.length ? renderRows(intakeRows) : (
              <p className="px-4 py-4 text-sm text-slate-500">No intake details shared.</p>
            )}
          </section>

          <section className="rounded-lg border border-slate-200">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-800">Uploaded reports</h3>
            </div>
            {files.length ? (
              <div className="divide-y divide-slate-100">
                {files.map((file, index) => (
                  <div key={`${file?.name || file}-${index}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span className="break-all text-slate-700">{file?.name || file}</span>
                    {file?.size ? <span className="shrink-0 text-slate-400">{Math.ceil(file.size / 1024)} KB</span> : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="px-4 py-4 text-sm text-slate-500">No reports uploaded yet.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function DoctorRequests() {
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState('All');
  const [notification, setNotification] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [viewRequest, setViewRequest] = useState(null);
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRequests = () => {
    setLoading(true);
    setError('');
    doctorApi.getRequests({ type: typeFilter, status: 'all', page: 1, page_size: 100 })
      .then((data) => {
        setRequests(Array.isArray(data?.requests) ? data.requests : []);
        setStats(data?.stats || {});
      })
      .catch((err) => {
        setRequests([]);
        setStats({});
        setError(err.message || 'Unable to load instant requests.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, [typeFilter]);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(null), 3000);
    return () => clearTimeout(timer);
  }, [notification]);

  const instantRequests = requests.filter((request) => ['Video', 'Audio', 'Chat'].includes(request.type));
  const filtered = instantRequests;
  const requestPagination = usePagination(filtered, 10);

  const pendingCount = stats.pendingCount ?? instantRequests.filter((request) => ACTIONABLE_STATUSES.has(request.status)).length;

  const handleAccept = (request) => {
    setConfirmModal({
      type: 'accept',
      request,
      title: `Accept ${request.concern} consultation?`,
      message: `Patient: ${request.patientName || request.patient} | Fee: Rs ${request.fee || 0}`,
    });
  };

  const handleDecline = (request) => {
    setConfirmModal({
      type: 'decline',
      request,
      title: 'Decline this consultation request?',
      message: 'The patient will be notified and offered another doctor.',
    });
  };

  const startConsultation = async (request) => {
    const availability = getStartAvailability(request);
    if (!availability.enabled) {
      setNotification({
        type: 'info',
        msg: request.schedule
          ? `This scheduled consultation can start at ${request.schedule.time || 'the booked time'}.`
          : availability.label,
      });
      return;
    }

    try {
      await doctorApi.startRequest(request.id, { source: 'instant_requests' });
      const tab = request.type.toLowerCase();
      navigate(`/doctor/consultations?tab=${tab}&start=${encodeURIComponent(request.id)}`);
    } catch (err) {
      setNotification({ type: 'info', msg: err.message || 'Unable to start this consultation.' });
    }
  };

  const confirmAction = async () => {
    if (!confirmModal) return;

    try {
      if (confirmModal.type === 'accept') {
        await doctorApi.acceptRequest(confirmModal.request.id, { source: 'instant_requests' });
        setNotification({
          type: 'success',
          msg: `Consultation with ${confirmModal.request.patientName || confirmModal.request.patient} accepted. Check Active/Scheduled.`,
        });
      } else {
        await doctorApi.declineRequest(confirmModal.request.id, { reason: 'Doctor declined from instant queue' });
        setNotification({
          type: 'info',
          msg: `Request from ${confirmModal.request.patientName || confirmModal.request.patient} declined.`,
        });
      }
      loadRequests();
    } catch (err) {
      setNotification({
        type: 'info',
        msg: err.message || 'Unable to update request.',
      });
    }

    setConfirmModal(null);
  };

  return (
    <div className="space-y-5">
      {notification && (
        <div className={`fixed right-4 top-4 z-40 max-w-sm rounded-lg border px-4 py-3 text-sm font-medium ${
          notification.type === 'success'
            ? 'border-emerald-200 bg-emerald-100 text-emerald-700'
            : 'border-blue-200 bg-blue-100 text-blue-700'
        }`}>
          {notification.msg}
        </div>
      )}

      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-full ${
                confirmModal.type === 'accept' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'
              }`}>
                <span className="text-xl font-bold">{confirmModal.type === 'accept' ? 'OK' : '!'}</span>
              </div>
              <h2 className="text-base font-bold text-slate-800 sm:text-lg">{confirmModal.title}</h2>
            </div>

            <div className="mb-4 rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-700">{confirmModal.message}</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-600 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction}
                className={`flex-1 rounded-lg px-4 py-2 font-medium text-white transition-colors ${
                  confirmModal.type === 'accept'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-orange-600 hover:bg-orange-700'
                }`}
              >
                {confirmModal.type === 'accept' ? 'Accept' : 'Decline'}
              </button>
            </div>
          </div>
        </div>
      )}

      <RequestDetailsModal request={viewRequest} onClose={() => setViewRequest(null)} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-lg font-bold text-slate-800 sm:text-xl">Instant Queue</h1>
        <p className="text-sm text-slate-500 sm:text-base">
            {loading ? 'Loading' : pendingCount} live consultation request{pendingCount !== 1 ? 's' : ''} need attention
        </p>
      </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TYPE_FILTERS.map((filter) => (
          <button
            key={filter}
            onClick={() => setTypeFilter(filter)}
            className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:py-1.5 sm:text-sm ${
              typeFilter === filter
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="py-14 text-center text-slate-400">
            <p className="text-base font-medium">Loading instant requests...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center text-slate-400">
            <p className="text-base font-medium">All caught up</p>
            <p className="mt-0.5 text-sm">No consultation requests in this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {['Type', 'Patient', 'Patient concern summary', 'Wait time', 'Fee', 'Status', 'Action'].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-2.5 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-4 sm:py-3 sm:text-sm">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requestPagination.paginatedItems.map((request) => {
                  const status = STATUS_INFO[request.status] || { label: request.status, cls: 'bg-slate-100 text-slate-600' };
                  const canRespond = ACTIONABLE_STATUSES.has(request.status);
                  const startAvailability = getStartAvailability(request);

                  return (
                    <tr key={request.id} className={`transition-colors hover:bg-slate-50/60 ${request.urgent ? 'bg-red-50/30' : ''}`}>
                      <td className="px-2.5 py-2 sm:px-4 sm:py-3.5">
                        <span className={`rounded-full px-2 py-0.5 text-sm font-medium ${TYPE_COLORS[request.type]}`}>
                          {request.type}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 sm:px-4 sm:py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                            <span className="text-sm font-bold text-emerald-700">{(request.patientName || request.patient).slice(-2)}</span>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{request.patientName || request.patient}</p>
                            {request.age && <span className="text-xs text-slate-400">Age {request.age}</span>}
                          </div>
                        </div>
                      </td>
                      <td className="max-w-56 px-4 py-3.5 text-sm text-slate-500">
                        <span className="font-semibold text-slate-700">{request.concern}</span>
                        <span className="mt-1 block line-clamp-2 leading-snug">{request.detail}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-sm text-slate-400">{formatRequestTime(request.createdAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-base font-semibold text-slate-800">Rs {request.fee || 0}</td>
                      <td className="px-2.5 py-2 sm:px-4 sm:py-3.5">
                        <span className={`rounded-full px-2 py-0.5 text-sm font-medium ${status.cls}`}>{status.label}</span>
                      </td>
                      <td className="px-2.5 py-2 sm:px-4 sm:py-3.5">
                        {canRespond ? (
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() => setViewRequest(request)}
                              className="rounded-md border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                            >
                              View
                            </button>
                            <button
                              onClick={() => handleAccept(request)}
                              className="rounded-md bg-emerald-500 px-2.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => handleDecline(request)}
                              className="rounded-md bg-red-50 px-2 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-100"
                            >
                              Decline
                            </button>
                          </div>
                        ) : STARTABLE_STATUSES.has(request.status) ? (
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() => setViewRequest(request)}
                              className="rounded-md border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => startConsultation(request)}
                              disabled={!startAvailability.enabled}
                              className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                            >
                              {startAvailability.label}
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              onClick={() => setViewRequest(request)}
                              className="rounded-md border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                            >
                              View
                            </button>
                            <span className="text-sm font-semibold text-slate-500">{status.label}</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination {...requestPagination} onPageChange={requestPagination.setPage} />
      </div>
    </div>
  );
}
