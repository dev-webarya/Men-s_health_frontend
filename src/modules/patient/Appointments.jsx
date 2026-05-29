import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { patientApi } from '../../apis/backendEndpoints';
import AudioConsultRoom from '../../components/consultation/AudioConsultRoom';
import ChatConsultRoom from '../../components/consultation/ChatConsultRoom';
import SecureMessageConsult from '../../components/consultation/SecureMessageConsult';
import VideoConsultRoom from '../../components/consultation/VideoConsultRoom';
import { PROFILE_DEFAULTS } from './patientPanelData';
import SimplePagination from './components/SimplePagination';

const FILTERS = ['All', 'Active', 'Upcoming', 'Completed', 'Cancelled'];
const PAGE_SIZE = 10;

function normalizeStatus(status, scheduleType = '') {
  const value = String(status || '').toLowerCase();
  if (['active', 'ongoing', 'in_progress', 'provider_assigned', 'in_waiting_room'].includes(value)) return 'active';
  if (['booked', 'scheduled', 'rescheduled'].includes(value)) return 'upcoming';
  if (['completed', 'cancelled', 'upcoming'].includes(value)) return value;
  if (String(scheduleType || '').toLowerCase() === 'instant') return 'active';
  return value || 'upcoming';
}

function normalizeType(value) {
  const normalized = String(value || 'Clinic').toLowerCase();
  if (normalized === 'video') return 'Video';
  if (normalized === 'audio') return 'Audio';
  if (normalized === 'chat') return 'Chat';
  if (normalized === 'message') return 'Message';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function formatFallbackDate(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
}

function formatFallbackTime(value) {
  if (!value) return '';
  if (typeof value === 'string' && !value.includes('T')) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? ''
    : parsed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function formatDisplayDateTime(value) {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function isPlaceholderDoctorName(value) {
  const normalized = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return ['', 'assigned doctor', 'doctor', 'assigned specialist'].includes(normalized);
}

function isPlaceholderTime(value) {
  const normalized = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return ['', '-', 'available now', 'now', 'instant'].includes(normalized);
}

function firstRealText(...values) {
  return values.find((value) => String(value || '').trim()) || '';
}

function getAppointmentPatientName(item, fallbackName = PROFILE_DEFAULTS.name) {
  const intakeData = item.intakeData || item.intake_data || {};
  const patientDetails = item.patientDetails || item.patient_details || {};
  const sources = [patientDetails, intakeData, item];

  for (const source of sources) {
    const useAlias = Boolean(source?.useAlias || source?.use_alias);
    const aliasName = firstRealText(source?.aliasName, source?.alias_name);
    const fullName = firstRealText(
      source?.fullName,
      source?.full_name,
      source?.patientName,
      source?.patient_name,
      source?.name,
    );
    const displayName = useAlias && aliasName ? aliasName : firstRealText(fullName, aliasName);
    if (displayName) return displayName;
  }

  return fallbackName;
}

function getLocalChatFlowDocuments(item) {
  if (typeof window === 'undefined') return [];
  try {
    const flow = JSON.parse(window.localStorage.getItem('chat_consultation_flow') || 'null');
    if (!flow?.intakeData) return [];
    const appointmentId = item.messageThreadId || item.message_thread_id || item.consultation_id || item.id || item._id;
    const sameConsultation = appointmentId && flow.consultationId && String(appointmentId) === String(flow.consultationId);
    const sameChatConcern = normalizeType(item.type || item.appointment_type || item.consultation_type) === 'Chat'
      && flow.intakeData.concernCategory
      && item.concern
      && String(flow.intakeData.concernCategory).toLowerCase() === String(item.concern).toLowerCase();
    if (!sameConsultation && !sameChatConcern) return [];
    return [
      ...(flow.intakeData.uploadedReports || []),
      ...(flow.intakeData.files || []),
      ...(flow.intakeData.attachments || []),
      ...(flow.intakeData.uploadedFiles || []),
    ];
  } catch {
    return [];
  }
}

function normalizeDocuments(item) {
  const intake = item.intakeData || item.intake_data || {};
  const messages = item.messages || item.chatMessages || item.chat_messages || [];
  const docs = [
    ...(item.uploadedReports || []),
    ...(item.uploaded_reports || []),
    ...(item.files || []),
    ...(item.attachments || []),
    ...(intake.uploadedReports || []),
    ...(intake.uploaded_reports || []),
    ...(intake.files || []),
    ...(intake.attachments || []),
    ...(intake.uploadedFiles || []),
    ...messages.flatMap((message) => message.attachments || []),
    ...getLocalChatFlowDocuments(item),
  ];
  const seen = new Set();
  return Array.from(docs || [])
    .map((doc, index) => {
      if (typeof doc === 'string') {
        return { name: doc, size: 0, type: '', url: '' };
      }
      const url = doc?.url || doc?.file_url || doc?.download_url || doc?.attachment_url || doc?.secure_url || '';
      return {
        ...doc,
        name: doc?.name || doc?.file_name || doc?.filename || doc?.attachment_name || `Document ${index + 1}`,
        size: doc?.size || doc?.file_size || doc?.file_size_bytes || 0,
        type: doc?.type || doc?.file_type || doc?.content_type || doc?.file_format || doc?.format || '',
        url,
        file_url: doc?.file_url || url,
        download_url: doc?.download_url || getDownloadUrl(url),
        downloadUrl: doc?.downloadUrl || doc?.download_url || getDownloadUrl(url),
      };
    })
    .filter((doc) => {
      if (!doc.name && !doc.url) return false;
      const key = documentKey(doc);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function getDownloadUrl(url) {
  if (!url) return '';
  if (!url.includes('/upload/') || url.includes('fl_attachment')) return url;
  return url.replace('/upload/', '/upload/fl_attachment/');
}

function documentKey(doc) {
  const url = String(doc.url || doc.file_url || doc.download_url || doc.downloadUrl || '').trim().toLowerCase();
  if (url) return `url:${url}`;
  return `name:${String(doc.name || '').trim().toLowerCase()}|size:${String(doc.size || '').trim()}`;
}

function normalizeAppointment(item) {
  const scheduledAt = item.scheduled_at || item.scheduledAt;
  const type = normalizeType(item.type || item.appointment_type || item.consultation_type);
  const date = item.date || item.appointment_date || item.scheduled_date || formatFallbackDate(scheduledAt);
  const rawTime = item.time || item.appointment_time || item.scheduled_time || formatFallbackTime(scheduledAt) || 'Async';
  const scheduleType = item.scheduleType || item.schedule_type || (String(rawTime).toLowerCase() === 'async' ? 'Async' : 'Scheduled');
  const status = normalizeStatus(item.status, scheduleType);
  const sessionStatus = item.sessionStatus || item.session_status;
  const consultationStatus = item.consultationStatus || item.consultation_status;
  const linkedCompleted = [sessionStatus, consultationStatus, item.completed_at, item.completedAt]
    .some((value) => String(value || '').toLowerCase() === 'completed' || Boolean(value && String(value).includes('T')));
  const resolvedStatus = linkedCompleted ? 'completed' : status;
  const bookedAt = item.booked_at || item.bookedAt || item.created_at || item.createdAt || item.payment_verified_at || item.paymentVerifiedAt;
  const fallbackTimestamp = bookedAt || item.ended_at || item.endedAt || item.completed_at || item.completedAt || item.updated_at || item.updatedAt;
  const time = isPlaceholderTime(rawTime) && (resolvedStatus === 'completed' || scheduleType === 'Instant')
    ? formatFallbackTime(fallbackTimestamp) || rawTime
    : rawTime;
  const concern = item.concern || item.reason || item.title || `${type} consultation`;
  const documents = normalizeDocuments(item);
  const intakeData = item.intakeData || item.intake_data || {};
  const patientDetails = item.patientDetails || item.patient_details || {};
  const patientName = getAppointmentPatientName(item);
  const doctorObject = typeof item.doctor === 'object' && item.doctor ? item.doctor : {};
  const rawDoctorName = firstRealText(
    item.doctor_name,
    item.doctorName,
    typeof item.doctor === 'string' ? item.doctor : '',
    doctorObject.name,
    item.assignedDoctor?.name,
    item.assigned_doctor?.name,
    item.doctor_snapshot?.name
  );
  const doctorName = isPlaceholderDoctorName(rawDoctorName) ? 'Doctor not assigned' : rawDoctorName;

  return {
    ...item,
    id: item.id || item._id,
    consultationId: item.consultationId || item.consultation_id || item.messageThreadId || item.message_thread_id || intakeData.consultation_id,
    messageThreadId: item.messageThreadId || item.message_thread_id || item.consultation_id || intakeData.consultation_id,
    doctorId: item.doctorId || item.doctor_id,
    doctor: doctorName,
    specialty: item.specialty || item.specialization || 'Verified specialist',
    type,
    appointment_type: String(type).toLowerCase(),
    concern,
    summary: item.summary || item.notes || `${concern} appointment with doctor.`,
    scheduleType,
    date,
    time,
    bookedAt,
    booked_at: bookedAt,
    status: resolvedStatus,
    statusLabel: resolvedStatus.replace(/_/g, ' '),
    paymentStatus: item.paymentStatus || item.payment_status,
    intakeData,
    patientDetails,
    patientName,
    files: documents,
    uploadedReports: documents,
    attachments: documents,
    privacyMode: item.privacyMode || item.privacy_mode || 'Alias',
    notificationLabel: item.notificationLabel || item.notification_label || 'Consultation reminder',
    prepNote: item.prepNote || item.prep_note || 'Keep relevant reports and questions ready.',
    nextStep: item.nextStep || item.next_step || 'Join or follow up from your patient panel.',
  };
}

function getConsultationRuntimeId(appointment) {
  const candidates = [
    appointment?.consultationId,
    appointment?.consultation_id,
    appointment?.messageThreadId,
    appointment?.message_thread_id,
    appointment?.intakeData?.consultation_id,
    appointment?.id,
  ];
  return candidates.find((value) => value && !String(value).startsWith('patient-appointment-')) || '';
}

function shouldUseLiveConsultationApi(appointment) {
  const id = getConsultationRuntimeId(appointment);
  const type = String(appointment?.type || '').toLowerCase();
  const status = String(appointment?.status || '').toLowerCase();
  const sessionStatus = String(appointment?.sessionStatus || appointment?.session_status || '').toLowerCase();
  const consultationStatus = String(appointment?.consultationStatus || appointment?.consultation_status || '').toLowerCase();
  if (!['video', 'audio', 'chat'].includes(type)) return false;
  if (!id || !['video', 'audio', 'chat'].some((prefix) => id.startsWith(`${prefix}-`))) return false;
  return !['completed', 'cancelled'].includes(status)
    && sessionStatus !== 'completed'
    && consultationStatus !== 'completed';
}

const INTAKE_DETAIL_FIELDS = [
  ['fullName', 'Full Name'],
  ['phoneNumber', 'Phone'],
  ['email', 'Email'],
  ['age', 'Age'],
  ['dob', 'DOB'],
  ['gender', 'Gender'],
  ['language', 'Language'],
  ['issueTitle', 'Issue Title'],
  ['description', 'Description'],
  ['duration', 'Duration'],
  ['severity', 'Severity'],
  ['medications', 'Current Medications'],
  ['previousDiagnosis', 'Previous Diagnosis'],
  ['allergies', 'Allergies'],
  ['aliasName', 'Alias Name'],
];

function appointmentDetailRows(appointment) {
  const source = { ...(appointment.intakeData || {}), ...(appointment.patientDetails || {}) };
  return INTAKE_DETAIL_FIELDS
    .map(([key, label]) => ({ label, value: formatDetailValue(source[key]) }))
    .filter((row) => row.value.trim() !== '');
}

function parseAppointmentDateTime(appointment) {
  if (!appointment?.date || !appointment?.time || appointment.time === 'Async') return null;
  const parsed = new Date(`${appointment.date} ${appointment.time}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function canJoinAppointment(appointment) {
  if (!appointment) return false;
  if (['active', 'ongoing', 'in_progress'].includes(String(appointment.status || '').toLowerCase())) return true;
  if (String(appointment.status || '').toLowerCase() !== 'upcoming' || appointment.scheduleType !== 'Scheduled') return false;
  const slotDate = parseAppointmentDateTime(appointment);
  if (!slotDate) return false;
  const now = new Date();
  return now >= slotDate;
}

function canOpenConsultation(appointment) {
  if (!appointment) return false;
  const status = String(appointment.status || '').toLowerCase();
  return !['cancelled', 'completed'].includes(status);
}

function buildDoctorPayload(appointment) {
  return {
    id: appointment.doctorId,
    name: appointment.doctor,
    specialty: appointment.specialty,
    verified: true,
    rating: 4.9,
    status: 'Available',
    availability: 'Available for this appointment',
  };
}

function buildIntakePayload(appointment, user, fallbackPatientName) {
  const appointmentPatientName = getAppointmentPatientName(appointment, fallbackPatientName);
  const source = { ...(appointment.intakeData || {}), ...(appointment.patientDetails || {}) };
  return {
    ...source,
    fullName: appointmentPatientName,
    aliasName: source.aliasName || source.alias_name || user?.alias || PROFILE_DEFAULTS.alias,
    phoneNumber: source.phoneNumber || source.phone || user?.phone || PROFILE_DEFAULTS.phone,
    email: source.email || user?.email || PROFILE_DEFAULTS.email,
    age: source.age || user?.age || PROFILE_DEFAULTS.age,
    language: source.language || user?.language || PROFILE_DEFAULTS.language,
    concernCategory: appointment.concern,
    issueTitle: appointment.concern,
    description: source.description || appointment.summary,
    duration: source.duration || appointment.scheduleType,
    severity: source.severity || 'Medium',
    consultationType: appointment.type,
    preferredDate: appointment.date,
    preferredTime: appointment.time,
    files: appointment.uploadedReports || appointment.files || [],
  };
}

function buildPaymentPayload(appointment) {
  return {
    status: 'success',
    amount: appointment.amount || 0,
    paymentId: appointment.paymentId || `patient-panel-${appointment.id}`,
    accessLabel: appointment.paymentStatus || (appointment.amount ? 'Paid' : 'Free'),
  };
}

function getAccessLabel(appointment) {
  if (appointment.paymentStatus) return appointment.paymentStatus;
  if (appointment.amount) return `Paid ₹${appointment.amount}`;
  return 'Free';
}

function formatFileSize(size) {
  if (!size) return '';
  const numeric = Number(size);
  if (!Number.isFinite(numeric) || numeric <= 0) return '';
  if (numeric < 1024) return `${numeric} B`;
  if (numeric < 1024 * 1024) return `${(numeric / 1024).toFixed(1)} KB`;
  return `${(numeric / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDetailValue(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value !== 'object') return String(value);
  if (Array.isArray(value)) {
    return value.map((item) => formatDetailValue(item)).filter(Boolean).join(', ');
  }
  return value.name || value.file_name || value.filename || value.label || value.title || value.value || JSON.stringify(value);
}

export default function PatientAppointments() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [filter, setFilter] = useState('All');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [activeConsultation, setActiveConsultation] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [apiAppointments, setApiAppointments] = useState([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const patientName = user?.name || PROFILE_DEFAULTS.name;

  useEffect(() => {
    let active = true;
    patientApi.getAppointments()
      .then((items) => {
        const list = Array.isArray(items) ? items : Array.isArray(items?.data) ? items.data : [];
        if (active) setApiAppointments(list.map(normalizeAppointment).filter((item) => item.id));
      })
      .catch((err) => {
        if (active) setNotice(err.message || 'Unable to load appointments.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredAppointments = useMemo(() => {
    if (filter === 'All') return apiAppointments;
    return apiAppointments.filter((item) => normalizeStatus(item.status, item.scheduleType) === filter.toLowerCase());
  }, [apiAppointments, filter]);
  const totalPages = Math.max(1, Math.ceil(filteredAppointments.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const selectedAppointment = useMemo(
    () => filteredAppointments.find((item) => item.id === selectedAppointmentId) || null,
    [filteredAppointments, selectedAppointmentId]
  );
  const selectedAppointmentExtraRows = useMemo(
    () => (selectedAppointment ? appointmentDetailRows(selectedAppointment) : []),
    [selectedAppointment]
  );
  const paginatedAppointments = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredAppointments.slice(start, start + PAGE_SIZE);
  }, [safeCurrentPage, filteredAppointments]);

  const handleViewToggle = (id) => {
    setSelectedAppointmentId(id);
  };

  const handleJoinAppointment = (appointment) => {
    const runtimeConsultationId = getConsultationRuntimeId(appointment);
    if (String(appointment.type || '').toLowerCase() === 'message' && runtimeConsultationId) {
      setSelectedAppointmentId(null);
      navigate(`/patient/messages?thread=${encodeURIComponent(runtimeConsultationId)}`);
      return;
    }
    setSelectedAppointmentId(null);
    setActiveConsultation({
      appointment,
      doctor: buildDoctorPayload(appointment),
      intakeData: buildIntakePayload(appointment, user, patientName),
      paymentData: buildPaymentPayload(appointment),
      consultationId: runtimeConsultationId || appointment.id,
      apiEnabled: shouldUseLiveConsultationApi(appointment),
    });
  };

  const handleCancelAppointment = async (appointment) => {
    try {
      await patientApi.cancelAppointment(appointment.id);
      setApiAppointments((prev) => prev.map((item) => (
        String(item.id) === String(appointment.id) ? { ...item, status: 'cancelled', statusLabel: 'cancelled' } : item
      )));
      setNotice('Appointment cancelled.');
    } catch (err) {
      setNotice(err.message || 'Unable to cancel appointment.');
    }
  };

  if (activeConsultation) {
    const { appointment, doctor, intakeData, paymentData, consultationId, apiEnabled } = activeConsultation;
    const closeRoom = () => setActiveConsultation(null);
    const completeRoom = async () => {
      try {
        await patientApi.completeAppointment(appointment.id);
      } catch (err) {
        setNotice(err.message || 'Unable to update appointment status.');
      }
      setApiAppointments((prev) => prev.map((item) => (
        String(item.id) === String(appointment.id)
          ? { ...item, status: 'completed', statusLabel: 'completed' }
          : item
      )));
      setActiveConsultation(null);
    };

    if (appointment.type === 'Video') {
      return (
        <VideoConsultRoom
          consultationId={consultationId}
          doctor={doctor}
          intakeData={intakeData}
          role="patient"
          apiEnabled={apiEnabled}
          backLabel="Back to appointments"
          onBack={closeRoom}
          onConsultationComplete={completeRoom}
        />
      );
    }

    if (appointment.type === 'Audio') {
      return (
        <AudioConsultRoom
          consultationId={consultationId}
          doctor={doctor}
          intakeData={intakeData}
          role="patient"
          apiEnabled={apiEnabled}
          backLabel="Back to appointments"
          onBack={closeRoom}
          onConsultationComplete={completeRoom}
        />
      );
    }

    if (appointment.type === 'Chat') {
      return (
        <ChatConsultRoom
          consultationId={consultationId}
          doctor={doctor}
          intakeData={intakeData}
          paymentData={paymentData}
          viewerRole="patient"
          apiEnabled={apiEnabled}
          ignoreStoredCompleted
          onBack={closeRoom}
          onBackHome={closeRoom}
          onConsultationComplete={completeRoom}
        />
      );
    }

    return (
      <SecureMessageConsult
        doctor={doctor}
        intakeData={intakeData}
        paymentStatus={paymentData}
        firstMessageFree
        showProgress={false}
        onGoMessages={() => navigate('/patient/messages')}
        onGoDashboard={closeRoom}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Appointments</h1>
          <p className="text-xs sm:text-sm text-slate-500">Simple row and column view with full details on View click.</p>
        </div>
        <button
          onClick={() => navigate('/consultation/selection')}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Book Consultation
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {notice && <div className="w-full rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{notice}</div>}
        {loading && <div className="w-full rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">Loading appointments...</div>}
        {FILTERS.map((item) => (
          <button
            key={item}
            onClick={() => {
              setFilter(item);
              setCurrentPage(1);
              setSelectedAppointmentId(null);
            }}
            className={`rounded-md border px-3 py-1.5 text-sm ${
              filter === item ? 'border-teal-600 text-teal-700' : 'border-slate-300 text-slate-600'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white -mx-2 sm:mx-0">
        <table className="min-w-full text-xs sm:text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Concern</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Patient</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Doctor</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Type</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Date</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Time</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Access</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Status</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Action</th>
            </tr>
          </thead>
          <tbody>
            {paginatedAppointments.map((appointment) => (
              <tr key={appointment.id} className="border-t border-slate-200">
                <td className="px-3 py-2 text-slate-800">{appointment.concern}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.patientName || patientName}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.doctor}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.type}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.date}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.time}</td>
                <td className="px-3 py-2 text-slate-700">{getAccessLabel(appointment)}</td>
                <td className="px-3 py-2 capitalize text-slate-700">{appointment.statusLabel || appointment.status}</td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => handleViewToggle(appointment.id)}
                    className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SimplePagination
        currentPage={safeCurrentPage}
        totalItems={filteredAppointments.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />

      {filteredAppointments.length === 0 && (
        <div className="rounded-md border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
          No appointments found.
        </div>
      )}

      {selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900">Appointment Details</h2>
              <button
                type="button"
                onClick={() => setSelectedAppointmentId(null)}
                className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700"
              >
                Close
              </button>
            </div>
            <div className="mt-3 grid gap-2 text-xs sm:text-sm sm:grid-cols-2">
              <DetailRow label="Patient" value={selectedAppointment.patientName || patientName} />
              <DetailRow label="Concern" value={selectedAppointment.concern} />
              <DetailRow label="Summary" value={selectedAppointment.summary} />
              <DetailRow label="Doctor" value={selectedAppointment.doctor} />
              <DetailRow label="Specialty" value={selectedAppointment.specialty} />
              <DetailRow label="Type" value={selectedAppointment.type} />
              <DetailRow label="Schedule Type" value={selectedAppointment.scheduleType} />
              <DetailRow label="Status" value={selectedAppointment.status} />
              <DetailRow label="Date" value={selectedAppointment.date} />
              <DetailRow label="Time" value={selectedAppointment.time} />
              <DetailRow label="Booked At" value={formatDisplayDateTime(selectedAppointment.bookedAt || selectedAppointment.booked_at)} />
              <DetailRow label="Access" value={getAccessLabel(selectedAppointment)} />
              <DetailRow label="Privacy" value={selectedAppointment.privacyMode} />
              <DetailRow label="Notification" value={selectedAppointment.notificationLabel} />
              <DetailRow label="Preparation Note" value={selectedAppointment.prepNote} />
              <DetailRow label="Next Step" value={selectedAppointment.nextStep} />
            </div>
            {selectedAppointmentExtraRows.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Submitted Form Details</p>
                <div className="mt-2 grid gap-2 text-xs sm:text-sm sm:grid-cols-2">
                  {selectedAppointmentExtraRows.map((row) => (
                    <DetailRow key={row.label} label={row.label} value={row.value} />
                  ))}
                </div>
              </div>
            )}
            {selectedAppointment.uploadedReports?.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Uploaded Reports</p>
                <div className="mt-2 divide-y divide-slate-200">
                  {selectedAppointment.uploadedReports.map((document, index) => (
                    <div key={`${document.name}-${index}`} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="break-words text-sm font-semibold text-slate-800">{document.name}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {[document.type, formatFileSize(document.size)].filter(Boolean).join(' | ') || 'Document attached'}
                        </p>
                      </div>
                      {document.url && (
                        <div className="flex flex-wrap gap-3">
                          <a
                            href={document.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex rounded-md border border-teal-200 px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                          >
                            View
                          </a>
                          <a
                            href={document.downloadUrl || getDownloadUrl(document.url)}
                            download={document.name}
                            className="inline-flex rounded-md border border-blue-200 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            Download
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {canOpenConsultation(selectedAppointment) ? (
                <button
                  onClick={() => handleJoinAppointment(selectedAppointment)}
                  className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  {canJoinAppointment(selectedAppointment) ? 'Join Now' : 'Open Consultation'}
                </button>
              ) : String(selectedAppointment.status || '').toLowerCase() === 'completed' ? (
                <button
                  type="button"
                  disabled
                  className="rounded-md bg-slate-300 px-4 py-2 text-sm font-medium text-white"
                >
                  Completed
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="rounded-md bg-slate-300 px-4 py-2 text-sm font-medium text-white"
                >
                  Join on Scheduled Time
                </button>
              )}
              <button
                onClick={() => navigate('/patient', { state: { followDoctorId: selectedAppointment.doctorId } })}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Follow Same Doctor
              </button>
              {String(selectedAppointment.status || '').toLowerCase() === 'upcoming' && (
                <button
                  onClick={() => handleCancelAppointment(selectedAppointment)}
                  className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Cancel Appointment
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }) {
  const displayValue = formatDetailValue(value);
  return (
    <div className="rounded-md border border-slate-200 p-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm text-slate-800">{displayValue || '-'}</p>
    </div>
  );
}
