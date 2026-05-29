import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import DoctorChat from './Chat';
import DoctorMessages from './Messages';
import DoctorCalls from './Calls';
import Pagination, { usePagination } from '../../components/doctor/Pagination';
import { formatSubmittedTime } from '../../components/doctor/LiveWaitTime';
import { doctorApi } from '../../apis/backendEndpoints';
import {
  ACTIVE_CONSULTATION_STATUSES,
  getResponseList,
  normalizeStatus,
} from '../../utils/doctorPanelData';

const MODE_TABS = [
  { key: 'all', label: 'All' },
  { key: 'video', label: 'Video' },
  { key: 'audio', label: 'Audio' },
  { key: 'chat', label: 'Chat' },
  { key: 'messages', label: 'Messages' },
];

const STATUS_FILTERS = [
  { key: 'all', label: 'All statuses' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled / Missed' },
];

const STATUS_INFO = {
  active: { label: 'Active', cls: 'bg-emerald-100 text-emerald-700' },
  provider_assigned: { label: 'Active', cls: 'bg-emerald-100 text-emerald-700' },
  in_waiting_room: { label: 'Waiting', cls: 'bg-orange-100 text-orange-700' },
  awaiting_doctor_reply: { label: 'Awaiting Reply', cls: 'bg-amber-100 text-amber-700' },
  awaiting_patient_reply: { label: 'Awaiting Patient', cls: 'bg-blue-100 text-blue-700' },
  scheduled: { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700' },
  completed: { label: 'Completed', cls: 'bg-slate-100 text-slate-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-100 text-red-700' },
  missed: { label: 'Missed', cls: 'bg-orange-100 text-orange-700' },
};

const PAYMENT_INFO = {
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  Pending: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  Refunded: 'bg-slate-50 text-slate-600 border-slate-200',
  Failed: 'bg-red-50 text-red-700 border-red-100',
};

function matchesTab(consultation, tab) {
  if (tab === 'all') return true;
  if (tab === 'messages') return consultation.type === 'Message';
  if (['video', 'audio', 'chat'].includes(tab)) return consultation.type.toLowerCase() === tab;
  return true;
}

function matchesStatus(consultation, status) {
  if (status === 'all') return true;
  if (status === 'cancelled') return consultation.status === 'cancelled' || consultation.status === 'missed';
  if (status === 'active') return ACTIVE_CONSULTATION_STATUSES.has(consultation.status);
  return consultation.status === status;
}

function normalizePayment(value) {
  const status = String(value || '').toLowerCase();
  if (['paid', 'success', 'captured'].includes(status)) return 'Paid';
  if (['failed', 'failure'].includes(status)) return 'Failed';
  if (['refunded', 'refund'].includes(status)) return 'Refunded';
  return 'Pending';
}

function formatDateTime(item) {
  if (item.dateTime) return item.dateTime;
  if (item.createdAtIso) return new Date(item.createdAtIso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  if (item.submittedAt) return new Date(item.submittedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  if (item.createdAt) return new Date(item.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  if (item.created_at) return new Date(item.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  const schedule = item.schedule || {};
  return [schedule.date, schedule.time].filter(Boolean).join(', ') || '-';
}

function firstText(...values) {
  return values.find((value) => typeof value === 'string' && value.trim())?.trim() || '';
}

function getPatientDisplayName(item, intake, patientDetails) {
  return firstText(
    item.patientName,
    item.patient_name,
    item.patientFullName,
    item.patient_full_name,
    item.fullName,
    item.full_name,
    item.name,
    intake.fullName,
    intake.full_name,
    intake.name,
    intake.patientName,
    intake.patient_name,
    patientDetails.fullName,
    patientDetails.full_name,
    patientDetails.name,
    item.patient
  ) || 'Patient';
}

function getSubmittedAt(item) {
  const intake = item.intakeData || item.intake_data || {};
  const paymentData = item.paymentData || item.payment_data || {};
  return (
    item.submittedAt ||
    item.submitted_at ||
    item.createdAtIso ||
    item.created_at_iso ||
    intake.submittedAt ||
    intake.submitted_at ||
    item.createdAt ||
    item.created_at ||
    item.booked_at ||
    item.bookedAt ||
    paymentData.created_at ||
    paymentData.createdAt ||
    item.updatedAt ||
    item.updated_at ||
    item.scheduled_at
  );
}

function consultationRow(item, type) {
  const status = normalizeStatus(item.status || item.sessionStatus || item.session_status || item.threadStatus);
  const intake = item.intakeData || item.intake_data || {};
  const patientDetails = item.patientDetails || item.patient_details || {};
  let patientName = getPatientDisplayName(item, intake, patientDetails);

  if (patientName.startsWith('User') && (item.age || intake.age || item.gender || intake.gender)) {
    const age = item.age || intake.age || '';
    const gender = item.gender || intake.gender || '';
    const parts = [];
    if (age) parts.push(`${age}y`);
    if (gender) parts.push(gender);
    if (parts.length) {
      patientName = `${patientName} (${parts.join(', ')})`;
    }
  }
  
  return {
    id: `${type}:${item.id || item.consultationId || item.threadId}`,
    rawId: item.id || item.consultationId || item.threadId,
    consultationId: item.consultationId,
    threadId: item.threadId || item.id,
    patient: item.patient || item.patientAlias || item.patient_alias || patientName,
    patientName,
    type,
    concern: item.concern || item.title || item.subject || item.reason || 'Consultation',
    title: item.title || item.issueTitle || item.concern || 'Consultation',
    description: item.description || item.detail || item.summary || item.message || '',
    dateTime: formatDateTime(item),
    status,
    payment: normalizePayment(item.paymentStatus || item.payment_status),
    action: type === 'Message' ? 'Reply' : type === 'Follow-up' ? 'View' : ['scheduled', 'provider_assigned', 'in_waiting_room', 'active'].includes(status) ? 'Start' : 'View',
    createdAt: getSubmittedAt(item),
    fee: item.fee,
    age: item.age || intake.age,
    gender: item.gender || intake.gender,
    language: item.language || intake.language,
    schedule: item.schedule,
    intakeData: intake,
    paymentData: item.paymentData || item.payment_data || {},
    raw: item,
  };
}

function mergeConsultationRows(...rowGroups) {
  const seen = new Set();
  return rowGroups.flat().filter((row) => {
    const key = row.id || `${row.type}:${row.rawId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function displayValue(value) {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  if (Array.isArray(value)) return value.length ? value.map(displayValue).join(', ') : '-';
  if (value && typeof value === 'object') return value.name || value.file_name || value.filename || value.label || JSON.stringify(value);
  return value || '-';
}

function ConsultationDetailsModal({ consultation, onClose, onAction }) {
  if (!consultation) return null;
  const intake = consultation.intakeData || {};
  const rows = [
    ['Patient', consultation.patientName || consultation.patient],
    ['Type', consultation.type],
    ['Concern', consultation.concern],
    ['Title', consultation.title],
    ['Description', consultation.description],
    ['Date and time', consultation.dateTime],
    ['Status', consultation.status],
    ['Payment', consultation.payment],
    ['Fee', consultation.fee ? `Rs ${consultation.fee}` : '-'],
    ['Age', consultation.age || intake.age],
    ['Gender', consultation.gender || intake.gender],
    ['Language', consultation.language || intake.language],
    ['Duration', intake.duration],
    ['Severity', intake.severity],
    ['Medications', intake.medications || intake.medication],
    ['Previous diagnosis', intake.previousDiagnosis],
    ['Allergies', intake.allergies],
  ];
  const files = intake.uploadedReports || intake.files || consultation.raw?.uploads || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[88vh] w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Consultation Details</h2>
            <p className="text-sm text-slate-500">{consultation.patientName || consultation.patient} · {consultation.type}</p>
          </div>
          <button onClick={onClose} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            Close
          </button>
        </div>

        <div className="max-h-[68vh] overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {rows.map(([label, value]) => (
              <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase text-slate-400">{label}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm font-semibold text-slate-800">{displayValue(value)}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-slate-200">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-800">Uploaded Reports</h3>
            </div>
            {Array.isArray(files) && files.length ? (
              <div className="divide-y divide-slate-100">
                {files.map((file, index) => (
                  <div key={`${displayValue(file)}-${index}`} className="px-4 py-3 text-sm font-medium text-slate-700">
                    {displayValue(file)}
                  </div>
                ))}
              </div>
            ) : (
              <p className="px-4 py-4 text-sm text-slate-500">No reports uploaded.</p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-4">
          <button onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            Close
          </button>
          <button onClick={() => onAction(consultation)} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            {consultation.action}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DoctorConsultations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [consultations, setConsultations] = useState([]);
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const activeTab = MODE_TABS.some((tab) => tab.key === searchParams.get('tab')) ? searchParams.get('tab') : 'all';
  const activeStatus = STATUS_FILTERS.some((status) => status.key === searchParams.get('status')) ? searchParams.get('status') : 'all';

  const loadConsultations = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    const [callsResult, chatsResult, messagesResult, followupsResult] = await Promise.allSettled([
      doctorApi.getCalls({ type: 'All', tab: 'all', page: 1, page_size: 100 }),
      doctorApi.getChatConsultations({ tab: 'all', page: 1, page_size: 100 }),
      doctorApi.getMessages({ page: 1, page_size: 100 }),
      doctorApi.getFollowUps({ tab: 'All', page: 1, page_size: 100 }),
    ]);

    const callRows = callsResult.status === 'fulfilled'
      ? getResponseList(callsResult.value, ['requests', 'calls', 'consultations', 'items', 'data']).map((item) => consultationRow(item, item.type || 'Video'))
      : [];
    const chatRows = chatsResult.status === 'fulfilled'
      ? getResponseList(chatsResult.value, ['requests', 'chats', 'consultations', 'items', 'data']).map((item) => consultationRow(item, 'Chat'))
      : [];
    const messageRows = messagesResult.status === 'fulfilled'
      ? getResponseList(messagesResult.value, ['messages', 'threads', 'requests', 'items', 'data']).map((item) => consultationRow(item, 'Message'))
      : [];
    const followupRows = followupsResult.status === 'fulfilled'
      ? getResponseList(followupsResult.value, ['followUps', 'followups', 'follow_ups', 'items', 'data']).map((item) => consultationRow(item, 'Follow-up'))
      : [];

    setConsultations(mergeConsultationRows(callRows, chatRows, messageRows, followupRows));

    const failed = [callsResult, chatsResult, messagesResult, followupsResult].filter((result) => result.status === 'rejected');
    setError(failed.length === 4 ? 'Unable to load consultations.' : '');
    setLoading(false);
  }, []);

  useEffect(() => {
    const initialTimer = setTimeout(() => loadConsultations(), 0);
    const timer = setInterval(() => loadConsultations({ silent: true }), 5000);
    window.addEventListener('focus', loadConsultations);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(timer);
      window.removeEventListener('focus', loadConsultations);
    };
  }, [loadConsultations]);

  const filtered = useMemo(
    () => consultations.filter((consultation) => matchesTab(consultation, activeTab) && matchesStatus(consultation, activeStatus)),
    [activeTab, activeStatus, consultations]
  );
  const consultationsPagination = usePagination(filtered, 10);

  const counts = useMemo(() => {
    const modeCounts = MODE_TABS.reduce((acc, tab) => {
      acc[tab.key] = consultations.filter((consultation) => matchesTab(consultation, tab.key)).length;
      return acc;
    }, {});
    const statusCounts = STATUS_FILTERS.reduce((acc, status) => {
      acc[status.key] = consultations.filter((consultation) => matchesStatus(consultation, status.key)).length;
      return acc;
    }, {});
    return { ...modeCounts, ...statusCounts };
  }, [consultations]);

  const updateMode = (tabKey) => {
    const next = {};
    if (tabKey !== 'all') next.tab = tabKey;
    if (activeStatus !== 'all') next.status = activeStatus;
    setSearchParams(next);
  };

  const updateStatus = (statusKey) => {
    const next = {};
    if (activeTab !== 'all') next.tab = activeTab;
    if (statusKey !== 'all') next.status = statusKey;
    setSearchParams(next);
  };

  const handleConsultationAction = (consultation) => {
    if (!consultation) return;
    const type = String(consultation.type || '').toLowerCase();
    if (type === 'message') {
      setSelectedConsultation(null);
      setSearchParams({ tab: 'messages' });
      return;
    }
    if (['video', 'audio', 'chat'].includes(type) && consultation.action !== 'View') {
      const next = { tab: type };
      const startId = consultation.consultationId || consultation.rawId;
      if (startId) next.start = startId;
      setSelectedConsultation(null);
      setSearchParams(next);
      return;
    }
    setSelectedConsultation(consultation);
  };

  return (
    <div className="space-y-5">
      <ConsultationDetailsModal
        consultation={selectedConsultation}
        onClose={() => setSelectedConsultation(null)}
        onAction={handleConsultationAction}
      />

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-lg font-bold text-slate-800 sm:text-xl">Consultations</h1>
          <p className="text-sm text-slate-500 sm:text-base">
            Video, audio, chat, and secure message consultations in one workspace.
          </p>
        </div>
        <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
          {loading ? 'Loading' : counts.active || 0} active - {counts.scheduled || 0} scheduled - {counts.completed || 0} completed
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
        {MODE_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => updateMode(tab.key)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === tab.key
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            {tab.label}
            <span className={`ml-1.5 ${activeTab === tab.key ? 'text-emerald-100' : 'text-slate-400'}`}>
              {counts[tab.key]}
            </span>
          </button>
        ))}
        </div>

        <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
          Status
          <select
            value={activeStatus}
            onChange={(event) => updateStatus(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            {STATUS_FILTERS.map((status) => (
              <option key={status.key} value={status.key}>
                {status.label} {counts[status.key] ?? 0}
              </option>
            ))}
          </select>
        </label>
      </div>

      {activeTab === 'chat' ? (
        <DoctorChat />
      ) : activeTab === 'messages' ? (
        <DoctorMessages />
      ) : activeTab === 'video' ? (
        <DoctorCalls initialTab="Video" />
      ) : activeTab === 'audio' ? (
        <DoctorCalls initialTab="Audio" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {['Patient', 'Type', 'Concern category', 'Date and time', 'Status', 'Payment', 'Action'].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-4">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm font-semibold text-slate-500">
                      Loading consultations...
                    </td>
                  </tr>
                ) : consultationsPagination.paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm font-semibold text-slate-500">
                      No consultations found.
                    </td>
                  </tr>
                ) : consultationsPagination.paginatedItems.map((consultation) => {
                  const status = STATUS_INFO[consultation.status] || STATUS_INFO.scheduled;
                  const patientLabel = consultation.patientName || consultation.patient || 'Patient';
                  return (
                    <tr key={consultation.id} className="transition-colors hover:bg-slate-50/60">
                      <td className="px-3 py-3 sm:px-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{patientLabel}</p>
                          <p className="text-xs font-medium text-slate-400">{formatSubmittedTime(consultation.createdAt)}</p>
                        </div>
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <span className={`rounded-full px-2 py-0.5 text-sm font-medium ${TYPE_COLORS[consultation.type] || 'bg-slate-100 text-slate-600'}`}>
                          {consultation.type}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-sm font-medium text-slate-700 sm:px-4">{consultation.concern}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-500 sm:px-4">{consultation.dateTime}</td>
                      <td className="px-3 py-3 sm:px-4">
                        <span className={`rounded-full px-2 py-0.5 text-sm font-medium ${status.cls}`}>{status.label}</span>
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <span className={`rounded-full border px-2 py-0.5 text-sm font-medium ${PAYMENT_INFO[consultation.payment]}`}>
                          {consultation.payment}
                        </span>
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <button
                          type="button"
                          onClick={() => handleConsultationAction(consultation)}
                          className="rounded-md border border-emerald-200 px-3 py-1.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                        >
                          {consultation.action}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination {...consultationsPagination} onPageChange={consultationsPagination.setPage} />
        </div>
      )}
    </div>
  );
}
