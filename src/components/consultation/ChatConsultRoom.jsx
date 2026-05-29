import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Lock,
  MessageCircle,
  Paperclip,
  PenLine,
  RefreshCw,
  Send,
  Shield,
  Stethoscope,
  X,
} from 'lucide-react';
import ConsultationCompletedScreen from './ConsultationCompletedScreen';
import AttachmentActions from '../common/AttachmentActions';
import { ConsultationStatusBadge } from './ConsultationWaitingStatus';
import { chatConsultationApi } from '../../apis/backendEndpoints';
import { useAuth } from '../../context/AuthContext';

const emptyPatient = {
  aliasName: 'Patient',
  concernCategory: '',
  duration: '',
  severity: '',
  medications: '',
  language: '',
  uploadedReports: [],
};

const CHAT_SESSION_EVENT = 'mh:chat-consult-session-updated';
const CHAT_SESSION_PREFIX = 'mh_chat_consult_session_v1:';
const MAX_VISIBLE_SESSION_SECONDS = 4 * 60 * 60;

const quickReplies = [
  'I have symptoms for a few days',
  'I want to share a report',
  'Can you explain the prescription?',
  'I need a follow-up',
];

const doctorQuickReplies = [
  'Please share when the symptoms started.',
  'Do you have any reports or prescriptions?',
  'Are you taking any medicines right now?',
  'I recommend a follow-up after this chat.',
];

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function getStoredAccessTokenSnapshot() {
  if (!canUseStorage()) return '';
  try {
    const session = safeParse(window.localStorage.getItem('mh_session'), null);
    return session?.user?.access_token || window.localStorage.getItem('access_token') || window.localStorage.getItem('token') || '';
  } catch {
    return '';
  }
}

function getSessionKey(consultationId) {
  return `${CHAT_SESSION_PREFIX}${consultationId || 'demo'}`;
}

function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeAttachment(file, fallback = 'attachment') {
  if (typeof file === 'string') return file;
  const url = file?.url || file?.file_url || file?.download_url || file?.downloadUrl || file?.href || file?.dataUrl || '';
  return {
    name: file?.name || file?.fileName || file?.filename || file?.attachment_name || fallback,
    size: file?.size || 0,
    type: file?.type || file?.attachment_type || file?.file_type || '',
    url,
    file_url: file?.file_url || file?.url || url,
    download_url: file?.download_url || file?.downloadUrl || url,
  };
}

function normalizeAttachments(files = []) {
  return Array.from(files || []).filter(Boolean).map((file, index) => normalizeAttachment(file, `attachment-${index + 1}`));
}

function dedupeAttachments(files = []) {
  const seen = new Set();
  return normalizeAttachments(files).filter((file) => {
    const key = typeof file === 'string'
      ? file
      : (file.url || file.file_url || file.download_url || `${file.name || ''}:${file.size || ''}:${file.type || ''}`);
    if (!key) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeMessage(message = {}) {
  return {
    ...message,
    id: message.id || `${Date.now()}-${Math.random()}`,
    timestamp: message.timestamp || new Date().toISOString(),
    attachments: normalizeAttachments(message.attachments || []),
  };
}

function normalizeApiMessage(message = {}) {
  const attachments = normalizeAttachments(
    message.attachments?.length
      ? message.attachments
      : message.attachment_name
        ? [{
            name: message.attachment_name,
            type: message.attachment_type,
            url: message.attachment_url,
          }]
        : [],
  );

  return normalizeMessage({
    id: message.id,
    sender: message.sender_role === 'doctor' ? 'doctor' : 'patient',
    text: message.content || '',
    attachments,
    timestamp: message.created_at,
    deliveryStatus: message.read_at ? 'Read' : message.delivered_at ? 'Delivered' : message.status || 'Sent',
  });
}

function mergeMessageLists(currentMessages = [], incomingMessages = []) {
  const merged = [];
  const seen = new Set();

  [...currentMessages, ...incomingMessages].forEach((message) => {
    const normalized = normalizeMessage(message);
    const key = String(normalized.id || '');
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    merged.push(normalized);
  });

  return merged.sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
}

function mergeSessionWithApi(currentSession, apiData = {}) {
  const hasApiMessages = Array.isArray(apiData.messages);
  const messages = Array.from(apiData.messages || []).map(normalizeApiMessage);
  const apiSessionStatus = String(apiData.session_status || '').toLowerCase();
  const apiConsultationStatus = String(apiData.consultation_status || '').toLowerCase();
  const apiSaysLive = ['active', 'live', 'in_progress'].includes(apiSessionStatus)
    || apiConsultationStatus === 'in_progress';
  const patientJoined = apiSaysLive ? true : (apiData.patient_joined ?? currentSession.patientJoined);
  const doctorJoined = apiSaysLive ? true : (apiData.doctor_joined ?? currentSession.doctorJoined);
  const startedAt = (patientJoined && doctorJoined)
    ? (apiData.started_at || apiData.startedAt || currentSession.startedAt || new Date().toISOString())
    : null;

  return {
    ...currentSession,
    consultationId: apiData.consultation_id || currentSession.consultationId,
    roomId: apiData.room_id || apiData.chat_room_id || currentSession.roomId,
    messages: hasApiMessages ? messages : mergeMessageLists(currentSession.messages || [], messages),
    patientJoined,
    doctorJoined,
    startedAt,
    durationSeconds: Number(apiData.elapsed_seconds || apiData.duration_seconds || 0) || currentSession.durationSeconds || 0,
    completed: apiSessionStatus === 'completed' || apiConsultationStatus === 'completed' || currentSession.completed,
    uploadedFiles: dedupeAttachments([
      ...(currentSession.uploadedFiles || []),
      ...messages.flatMap((message) => message.attachments || []),
    ]),
    websocketUrl: apiData.websocket_url || currentSession.websocketUrl,
    updatedAt: new Date().toISOString(),
  };
}

function buildDefaultSession(consultationId, intakeData = emptyPatient) {
  const reports = dedupeAttachments(
    (intakeData?.files?.length ? intakeData.files : null) ||
    intakeData?.uploadedReports ||
    emptyPatient.uploadedReports,
  );

  return {
    consultationId,
    messages: [],
    patientJoined: false,
    doctorJoined: false,
    startedAt: null,
    completed: false,
    uploadedFiles: reports,
    updatedAt: new Date().toISOString(),
  };
}

function readChatSession(consultationId, intakeData) {
  const fallback = buildDefaultSession(consultationId, intakeData);
  if (!canUseStorage()) return fallback;

  const stored = safeParse(window.localStorage.getItem(getSessionKey(consultationId)), null);
  if (!stored) return fallback;

  return {
    ...fallback,
    ...stored,
    messages: Array.from(stored.messages || []).map(normalizeMessage),
    uploadedFiles: dedupeAttachments(stored.uploadedFiles?.length ? stored.uploadedFiles : fallback.uploadedFiles),
  };
}

function ensureLocalLiveState(session, viewerRole) {
  const patientJoined = viewerRole === 'patient' ? true : Boolean(session.patientJoined);
  const doctorJoined = viewerRole === 'doctor' ? true : Boolean(session.doctorJoined);
  const shouldBeLive = patientJoined && doctorJoined && !session.completed;

  return {
    ...session,
    patientJoined,
    doctorJoined,
    startedAt: shouldBeLive ? (session.startedAt || new Date().toISOString()) : session.startedAt || null,
  };
}

function writeChatSession(consultationId, session) {
  if (!canUseStorage()) return;
  const nextSession = {
    ...session,
    messages: Array.from(session.messages || []).map(normalizeMessage),
    uploadedFiles: dedupeAttachments(session.uploadedFiles || []),
    updatedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(getSessionKey(consultationId), JSON.stringify(nextSession));
  window.dispatchEvent(new CustomEvent(CHAT_SESSION_EVENT, { detail: { consultationId } }));
}

function formatDuration(totalSeconds = 0) {
  const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function elapsedFromStartedAt(startedAt) {
  const startTime = new Date(startedAt || '').getTime();
  if (!Number.isFinite(startTime)) return 0;
  return Math.max(0, Math.floor((Date.now() - startTime) / 1000));
}

function formatMessageTime(date) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

function DetailTile({ label, value, className = '' }) {
  return (
    <div className={`rounded-lg bg-slate-50 px-3 py-2.5 ${className}`}>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value || 'Not shared'}</p>
    </div>
  );
}

function PatientSummaryPanel({
  intakeData = {},
  reports = [],
  patientSummary,
  doctor,
  sessionStatus,
  connectionStatus,
  elapsedSeconds,
}) {
  const displayName = intakeData.useAlias
    ? intakeData.aliasName || intakeData.fullName
    : intakeData.fullName || intakeData.aliasName || patientSummary?.name;

  const doctorName = doctor?.name || doctor?.fullName || 'Doctor';

  const keyItems = [
    ['Patient', displayName],
    ['Concern', intakeData.concernCategory || patientSummary?.concernCategory],
    ['Description', intakeData.description],
    ['Age / Gender', [intakeData.age, intakeData.gender].filter(Boolean).join(' / ')],
    ['Phone', intakeData.phoneNumber || intakeData.phone],
    ['Email', intakeData.email],
    ['Duration', intakeData.duration || patientSummary?.duration],
    ['Severity', intakeData.severity || patientSummary?.severity],
    ['Medication', intakeData.medications || patientSummary?.medications],
    ['Allergies', intakeData.allergies],
    ['Previous diagnosis', intakeData.previousDiagnosis],
    ['Language', intakeData.language || patientSummary?.language],
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-base font-bold text-slate-950">Patient details</h3>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          {sessionStatus}
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2">
        <DetailTile label="Timer" value={formatDuration(elapsedSeconds)} className="bg-teal-50 text-teal-800" />
        <DetailTile label="Connection" value={connectionStatus} />
        <DetailTile label="Payment" value={patientSummary?.paymentStatus} />
        <DetailTile label="Doctor" value={doctorName} />
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
        {keyItems.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 px-3 py-2.5 text-sm">
            <span className="font-bold uppercase tracking-wide text-slate-400 text-[11px]">{label}</span>
            <span className="break-words font-semibold text-slate-800">{value || 'Not shared'}</span>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <AttachmentActions files={reports} title="Uploaded reports" compact />
      </div>
    </section>
  );
}

function MessageBubble({ message, viewerRole = 'patient' }) {
  const isPatient = message.sender === 'patient';
  const isOwnMessage = message.sender === viewerRole;

  return (
    <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm shadow-sm sm:max-w-[72%] ${
          isOwnMessage
            ? 'rounded-br-md bg-teal-600 text-white'
            : 'rounded-bl-md border border-slate-100 bg-white text-slate-900'
        }`}
      >
        <p className={`mb-1 text-[11px] font-black uppercase tracking-wide ${isOwnMessage ? 'text-teal-50' : 'text-teal-700'}`}>
          {isPatient ? 'Patient' : 'Doctor'}
        </p>
        {message.text && <p className="leading-6">{message.text}</p>}

        {message.attachments?.length > 0 && (
          <div className="mt-2 space-y-2">
            <AttachmentActions files={message.attachments} compact />
          </div>
        )}

        <div
          className={`mt-2 flex items-center justify-end gap-2 text-[11px] font-medium ${
            isOwnMessage ? 'text-teal-50' : 'text-slate-500'
          }`}
        >
          <span>{formatMessageTime(message.timestamp)}</span>
          {isPatient && <span>{message.deliveryStatus}</span>}
        </div>
      </div>
    </div>
  );
}

export default function ChatConsultRoom({
  consultationId,
  doctor = null,
  intakeData = emptyPatient,
  paymentData,
  viewerRole = 'patient',
  initiallyCompleted = false,
  ignoreStoredCompleted = false,
  apiEnabled = true,
  onBack,
  onBackHome,
  onConsultationComplete,
}) {
  const { user } = useAuth();
  const patientSummary = useMemo(
    () => ({
      name: intakeData?.aliasName || intakeData?.fullName || emptyPatient.aliasName,
      concernCategory: intakeData?.concernCategory || emptyPatient.concernCategory,
      duration: intakeData?.duration || emptyPatient.duration,
      severity: paymentData?.severity || intakeData?.severity || emptyPatient.severity,
      medications: intakeData?.medications || emptyPatient.medications,
      language: intakeData?.language || emptyPatient.language,
      uploadedReports:
        (intakeData?.files?.length ? Array.from(intakeData.files) : null) ||
        intakeData?.uploadedReports ||
        emptyPatient.uploadedReports,
      paymentStatus: paymentData?.status || 'success',
    }),
    [intakeData, paymentData],
  );

  const [chatSession, setChatSession] = useState(() => readChatSession(consultationId, intakeData));
  const [inputText, setInputText] = useState('');
  const [doctorInputText, setDoctorInputText] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('connected');
  const [apiError, setApiError] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const sessionInitRef = useRef('');
  const [isApiConnected, setIsApiConnected] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completedDuration, setCompletedDuration] = useState(() => Number(chatSession.durationSeconds || 0) || null);
  const [showEndModal, setShowEndModal] = useState(false);
  const [isCompleted, setIsCompleted] = useState(() => initiallyCompleted || (!ignoreStoredCompleted && chatSession.completed));
  const [showMobileDetails, setShowMobileDetails] = useState(false);
  const [activeDoctorAction, setActiveDoctorAction] = useState('');
  const [doctorNoteText, setDoctorNoteText] = useState(() => chatSession.doctorNote?.text || '');
  const [prescriptionText, setPrescriptionText] = useState(() => chatSession.prescription?.text || '');
  const [followUpText, setFollowUpText] = useState(() => chatSession.followUp?.text || 'Follow-up recommended after 7 days.');
  const messagesEndRef = useRef(null);
  const messagesScrollRef = useRef(null);
  const shouldStickToBottomRef = useRef(true);
  const forceNextScrollRef = useRef(false);
  const socketRef = useRef(null);
  const authTokenRef = useRef(user?.access_token || getStoredAccessTokenSnapshot());
  const isDoctorView = viewerRole === 'doctor';
  const doctorName = isDoctorView ? 'You' : doctor?.name || doctor?.fullName || doctor?.full_name || 'Assigned Doctor';
  const doctorSpecialty = doctor?.specialty || doctor?.specialization || doctor?.subspecialty || '';
  const roomParticipantName = isDoctorView ? patientSummary.name : doctorName;
  const roomParticipantSubtitle = isDoctorView ? patientSummary.concernCategory : doctorSpecialty;
  const doctorJoined = Boolean(chatSession.doctorJoined);
  const patientJoined = Boolean(chatSession.patientJoined);
  const bothParticipantsJoined = doctorJoined && patientJoined;
  const isLive = bothParticipantsJoined && !isCompleted;
  const sessionStatus = isCompleted ? 'ENDED' : isLive ? 'LIVE' : 'WAITING';
  const uploadedFiles = dedupeAttachments(chatSession.uploadedFiles?.length ? chatSession.uploadedFiles : patientSummary.uploadedReports);
  const messages = useMemo(
    () => Array.from(chatSession.messages || []).map((message) => ({
      ...message,
      timestamp: message.timestamp || new Date().toISOString(),
    })),
    [chatSession.messages],
  );
  const composerText = isDoctorView ? doctorInputText : inputText;
  const setComposerText = isDoctorView ? setDoctorInputText : setInputText;
  const isDoctorTyping = !isDoctorView && false;

  const handleChatSocketEvent = (event = {}) => {
    const eventType = String(event.event_type || '').replace(/-/g, '_');
    const payload = event.payload || {};
    if (eventType === 'waiting_status' || eventType === 'consultation_started' || eventType === 'user_joined') {
      const mergedSession = mergeSessionWithApi(readChatSession(consultationId, intakeData), payload);
      writeChatSession(consultationId, mergedSession);
      setChatSession(mergedSession);
      setConnectionStatus(payload.patient_joined && payload.doctor_joined ? 'connected' : 'waiting');
    }
    if (eventType === 'message_sent' || eventType === 'attachment_sent') {
      const message = payload.message;
      if (!message) return;
      updateChatSession((currentSession) => {
        if (currentSession.messages.some((item) => String(item.id) === String(message.id))) return currentSession;
        return {
          ...currentSession,
          messages: [...currentSession.messages, normalizeApiMessage(message)],
          patientJoined: message.sender_role === 'patient' ? true : currentSession.patientJoined,
          doctorJoined: message.sender_role === 'doctor' ? true : currentSession.doctorJoined,
          startedAt: (
            (message.sender_role === 'patient' ? true : currentSession.patientJoined) &&
            (message.sender_role === 'doctor' ? true : currentSession.doctorJoined)
          )
            ? (currentSession.startedAt || new Date().toISOString())
            : currentSession.startedAt,
        };
      });
    }
    if (eventType === 'message_read' && payload.message) {
      updateChatSession((currentSession) => ({
        ...currentSession,
        messages: currentSession.messages.map((message) => (
          String(message.id) === String(payload.message.id)
            ? { ...message, deliveryStatus: 'Read' }
            : message
        )),
      }));
    }
    if (eventType === 'typing_start' || eventType === 'typing_stop') {
      setConnectionStatus(eventType === 'typing_start' ? 'typing' : 'connected');
    }
    if (eventType === 'end_chat') {
      setIsCompleted(true);
      socketRef.current?.close();
    }
    if (eventType === 'user_left' || eventType === 'connection_lost') setConnectionStatus('disconnected');
    if (eventType === 'reconnect' || eventType === 'user_joined') setConnectionStatus('connected');
  };

  useEffect(() => {
    let active = true;

    const initSession = async () => {
      const currentSession = readChatSession(consultationId, intakeData);
      const localSession = ensureLocalLiveState({
        ...currentSession,
        completed: initiallyCompleted || (!ignoreStoredCompleted && currentSession.completed),
      }, viewerRole);

      writeChatSession(consultationId, localSession);
      setChatSession(localSession);
      setIsCompleted(Boolean(localSession.completed));
      setCompletedDuration(Number(localSession.durationSeconds || 0) || null);

      if (!apiEnabled || !consultationId || String(consultationId).startsWith('demo')) {
        setIsApiConnected(false);
        return;
      }
      const initKey = `${consultationId}:${apiEnabled}:${isDoctorView}`;
      if (sessionInitRef.current === initKey) return;
      sessionInitRef.current = initKey;

      setIsSyncing(true);
      setApiError('');
      try {
        const authToken = authTokenRef.current;
        const preflight = await chatConsultationApi.getStatus(consultationId, authToken).catch(() => null);
        const preflightSessionStatus = String(preflight?.session_status || '').toLowerCase();
        const preflightConsultationStatus = String(preflight?.consultation_status || '').toLowerCase();
        if (preflightSessionStatus === 'completed' || preflightConsultationStatus === 'completed') {
          const completedSession = { ...localSession, completed: true };
          writeChatSession(consultationId, completedSession);
          setChatSession(completedSession);
          setIsCompleted(true);
          setIsApiConnected(false);
          return;
        }
        await chatConsultationApi.createSession(consultationId, undefined, authToken).catch(() => null);
        const joined = await chatConsultationApi.joinSession(consultationId, { role: viewerRole }, authToken);
        await chatConsultationApi.startSession(consultationId, { role: viewerRole }, authToken).catch(() => null);
        const status = await chatConsultationApi.getStatus(consultationId, authToken).catch(() => joined);
        if (!active) return;
        const mergedSession = mergeSessionWithApi(localSession, status || joined);
        const apiSession = mergedSession;
        writeChatSession(consultationId, apiSession);
        setChatSession(apiSession);
        setIsCompleted(Boolean(apiSession.completed));
        setConnectionStatus(
          isDoctorView
            ? status?.doctor_connection_status || joined?.doctor_connection_status || 'connected'
            : status?.patient_connection_status || joined?.patient_connection_status || 'connected'
        );
        setIsApiConnected(true);
        const roomId = status?.room_id || status?.chat_room_id || joined?.room_id || joined?.chat_room_id || apiSession.roomId;
        if (roomId && !socketRef.current) {
          const socket = new WebSocket(chatConsultationApi.apiWebsocketUrl(roomId, { token: authToken }));
          socketRef.current = socket;
          socket.onopen = () => {
            setConnectionStatus('connected');
            socket.send(JSON.stringify({
              event_type: 'join-room',
              payload: { viewerRole, consultation_id: consultationId },
            }));
          };
          socket.onmessage = (event) => {
            try {
              handleChatSocketEvent(JSON.parse(event.data));
            } catch (error) {
              console.error('Invalid chat socket event:', error);
            }
          };
          socket.onclose = () => setConnectionStatus('disconnected');
          socket.onerror = () => setConnectionStatus('disconnected');
        }
      } catch (error) {
        if (!active) return;
        console.error('Unable to join chat session:', error);
        setApiError(error.message || 'Unable to connect to chat session.');
        setIsApiConnected(false);
      } finally {
        if (active) setIsSyncing(false);
      }
    };

    initSession();

    return () => {
      active = false;
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [consultationId, intakeData, initiallyCompleted, ignoreStoredCompleted, isDoctorView, apiEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleUpdate = (event) => {
      if (event.type === 'storage' && event.key !== getSessionKey(consultationId)) return;
      if (event.type === CHAT_SESSION_EVENT && event.detail?.consultationId !== consultationId) return;
      const nextSession = readChatSession(consultationId, intakeData);
      setChatSession(nextSession);
      setIsCompleted(Boolean(initiallyCompleted || (!ignoreStoredCompleted && nextSession.completed)));
      setCompletedDuration(Number(nextSession.durationSeconds || 0) || null);
    };

    window.addEventListener(CHAT_SESSION_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(CHAT_SESSION_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [consultationId, intakeData, initiallyCompleted, ignoreStoredCompleted]);

  useEffect(() => {
    if (!apiEnabled || !consultationId || String(consultationId).startsWith('demo') || isCompleted) return undefined;

    let cancelled = false;
    const syncThread = async () => {
      try {
        const status = await chatConsultationApi.getStatus(consultationId, authTokenRef.current);
        if (cancelled) return;
        updateChatSession((currentSession) => mergeSessionWithApi(currentSession, status));
        setIsApiConnected(true);
        setApiError('');
        if (status?.patient_joined && status?.doctor_joined) {
          setConnectionStatus('connected');
        }
      } catch (error) {
        if (!cancelled) {
          console.warn('Unable to refresh chat thread:', error);
          setIsApiConnected(false);
        }
      }
    };

    const intervalId = window.setInterval(syncThread, 2000);
    syncThread();

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [apiEnabled, consultationId, isCompleted]);

  useEffect(() => {
    if (bothParticipantsJoined && !chatSession.startedAt && !isCompleted) {
      updateChatSession((currentSession) => ({
        ...currentSession,
        startedAt: currentSession.startedAt || new Date().toISOString(),
      }));
      return undefined;
    }

    if (!isLive || !chatSession.startedAt || isCompleted) {
      if (!isCompleted) setElapsedSeconds(0);
      return undefined;
    }

    const timer = window.setInterval(() => {
      const nextElapsed = elapsedFromStartedAt(chatSession.startedAt);
      if (nextElapsed > MAX_VISIBLE_SESSION_SECONDS) {
        setElapsedSeconds(0);
        updateChatSession((currentSession) => ({ ...currentSession, startedAt: null }));
        return;
      }
      setElapsedSeconds(nextElapsed);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [bothParticipantsJoined, chatSession.startedAt, isCompleted, isLive]);

  const scrollMessagesToBottom = (behavior = 'smooth') => {
    const container = messagesScrollRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior });
  };

  const updateMessageScrollIntent = () => {
    const container = messagesScrollRef.current;
    if (!container) return;
    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldStickToBottomRef.current = distanceFromBottom < 80;
  };

  useEffect(() => {
    if (!forceNextScrollRef.current && !shouldStickToBottomRef.current) return;
    scrollMessagesToBottom(forceNextScrollRef.current ? 'smooth' : 'auto');
    forceNextScrollRef.current = false;
  }, [messages.length, messages[messages.length - 1]?.id, isDoctorTyping]);

  const updateChatSession = (updater) => {
    const currentSession = readChatSession(consultationId, intakeData);
    const nextSession = updater(currentSession);
    writeChatSession(consultationId, nextSession);
    setChatSession(nextSession);
  };

  const addMessage = (sender, text, attachments = []) => {
    if ((!text.trim() && attachments.length === 0) || isCompleted) return;

    const messageId = Date.now();
    const nextMessage = {
      id: messageId,
      sender,
      text: text.trim(),
      attachments: normalizeAttachments(attachments),
      timestamp: new Date().toISOString(),
      deliveryStatus: sender === 'patient' ? 'Sent' : undefined,
    };

    updateChatSession((currentSession) => ({
      ...currentSession,
      messages: [
        ...currentSession.messages.map((message) =>
          sender === 'doctor' && message.sender === 'patient'
            ? { ...message, deliveryStatus: 'Read' }
            : message,
        ),
        nextMessage,
      ],
      patientJoined: sender === 'patient' ? true : currentSession.patientJoined,
      doctorJoined: sender === 'doctor' ? true : currentSession.doctorJoined,
      startedAt: (
        (sender === 'patient' ? true : currentSession.patientJoined) &&
        (sender === 'doctor' ? true : currentSession.doctorJoined)
      )
        ? (currentSession.startedAt || new Date().toISOString())
        : currentSession.startedAt,
    }));

    if (sender === 'doctor') {
      setDoctorInputText('');
    } else {
      setInputText('');
    }

    if (sender === 'patient') {
      window.setTimeout(() => {
        updateChatSession((currentSession) => ({
          ...currentSession,
          messages: currentSession.messages.map((message) =>
            message.id === messageId ? { ...message, deliveryStatus: currentSession.doctorJoined ? 'Read' : 'Delivered' } : message,
          ),
        }));
      }, 500);
    }
  };

  const addRemoteMessage = (message) => {
    updateChatSession((currentSession) => ({
      ...currentSession,
      messages: mergeMessageLists(currentSession.messages, [normalizeApiMessage(message)]),
      patientJoined: message.sender_role === 'patient' ? true : currentSession.patientJoined,
      doctorJoined: message.sender_role === 'doctor' ? true : currentSession.doctorJoined,
      startedAt: (
        (message.sender_role === 'patient' ? true : currentSession.patientJoined) &&
        (message.sender_role === 'doctor' ? true : currentSession.doctorJoined)
      )
        ? (currentSession.startedAt || new Date().toISOString())
        : currentSession.startedAt,
    }));
  };

  const addPatientMessage = async (text, attachments = []) => {
    if ((!text.trim() && attachments.length === 0) || isCompleted) return;
    if (apiEnabled && consultationId && attachments.length === 0) {
      try {
        setApiError('');
        const message = await chatConsultationApi.sendMessage(consultationId, {
          content: text.trim(),
          message_type: 'text',
        }, authTokenRef.current);
        addRemoteMessage(message);
        setInputText('');
        return;
      } catch (error) {
        console.error('Unable to send chat message:', error);
        setApiError(error.message || 'Unable to send message. Please retry after reconnecting.');
        setIsApiConnected(false);
        return;
      }
    }
    if (socketRef.current?.readyState === WebSocket.OPEN && attachments.length === 0) {
      socketRef.current.send(JSON.stringify({
        event_type: 'message_sent',
        payload: { content: text.trim(), message_type: 'text' },
      }));
      setInputText('');
      return;
    }
    addMessage('patient', text, attachments);
  };

  const addDoctorMessage = async (text, attachments = []) => {
    if (!isDoctorView || (!text.trim() && attachments.length === 0) || isCompleted) return;
    if (apiEnabled && consultationId && attachments.length === 0) {
      try {
        setApiError('');
        const message = await chatConsultationApi.sendMessage(consultationId, {
          content: text.trim(),
          message_type: 'text',
        }, authTokenRef.current);
        addRemoteMessage(message);
        setDoctorInputText('');
        return;
      } catch (error) {
        console.error('Unable to send doctor chat message:', error);
        setApiError(error.message || 'Unable to send message. Please retry after reconnecting.');
        setIsApiConnected(false);
        return;
      }
    }
    if (socketRef.current?.readyState === WebSocket.OPEN && attachments.length === 0) {
      socketRef.current.send(JSON.stringify({
        event_type: 'message_sent',
        payload: { content: text.trim() || 'Shared an attachment with the patient.', message_type: 'text' },
      }));
      setDoctorInputText('');
      return;
    }
    addMessage('doctor', text, attachments);
  };

  const handleSendMessage = () => {
    forceNextScrollRef.current = true;
    if (isDoctorView) {
      addDoctorMessage(doctorInputText);
      return;
    }
    addPatientMessage(inputText);
  };

  const handleInputKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const handleDoctorInputKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      forceNextScrollRef.current = true;
      addDoctorMessage(doctorInputText);
    }
  };

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      if (isApiConnected && consultationId) {
        try {
          setApiError('');
          for (const file of files) {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('content', 'Uploaded medical report for review.');
            const response = await chatConsultationApi.uploadAttachment(consultationId, formData, authTokenRef.current);
            addRemoteMessage(response.message);
          }
          event.target.value = '';
          return;
        } catch (error) {
          console.error('Unable to upload chat attachment:', error);
          setApiError(error.message || 'Unable to upload attachment. Showing it locally for now.');
        }
      }
      const normalizedFiles = normalizeAttachments(files);
      forceNextScrollRef.current = true;
      updateChatSession((currentSession) => ({
        ...currentSession,
        uploadedFiles: dedupeAttachments([...normalizeAttachments(currentSession.uploadedFiles), ...normalizedFiles]),
        patientJoined: true,
      }));
      addPatientMessage('Uploaded medical report for review.', files);
    }
    event.target.value = '';
  };

  const handleDoctorFileUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      if (isApiConnected && consultationId) {
        try {
          setApiError('');
          for (const file of files) {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('content', 'Shared a file with the patient.');
            const response = await chatConsultationApi.uploadAttachment(consultationId, formData, authTokenRef.current);
            addRemoteMessage(response.message);
          }
          event.target.value = '';
          return;
        } catch (error) {
          console.error('Unable to upload doctor attachment:', error);
          setApiError(error.message || 'Unable to upload attachment. Showing it locally for now.');
        }
      }
      forceNextScrollRef.current = true;
      addDoctorMessage('Shared a file with the patient.', files);
    }
    event.target.value = '';
  };

  const saveDoctorNote = () => {
    if (!doctorNoteText.trim()) return;

    updateChatSession((currentSession) => ({
      ...currentSession,
      doctorNote: {
        text: doctorNoteText.trim(),
        savedAt: new Date().toISOString(),
      },
    }));
    setActiveDoctorAction('');
  };

  const sendPrescription = () => {
    if (!prescriptionText.trim()) return;

    updateChatSession((currentSession) => ({
      ...currentSession,
      prescription: {
        text: prescriptionText.trim(),
        sentAt: new Date().toISOString(),
      },
    }));
    forceNextScrollRef.current = true;
    addDoctorMessage(`Prescription:\n${prescriptionText.trim()}`);
    setActiveDoctorAction('');
  };

  const sendFollowUp = () => {
    if (!followUpText.trim()) return;

    updateChatSession((currentSession) => ({
      ...currentSession,
      followUp: {
        text: followUpText.trim(),
        sentAt: new Date().toISOString(),
      },
    }));
    forceNextScrollRef.current = true;
    addDoctorMessage(`Follow-up recommendation:\n${followUpText.trim()}`);
    setActiveDoctorAction('');
  };

  const reconnectChat = () => {
    setConnectionStatus('connected');
  };

  const confirmEndConsultation = async () => {
    setShowEndModal(false);
    let finalDuration = elapsedSeconds;
    if (isApiConnected && consultationId) {
      try {
        setApiError('');
        const ended = await chatConsultationApi.endSession(consultationId, { reason: 'completed_by_user' }, authTokenRef.current);
        finalDuration = Number(ended?.elapsed_seconds || ended?.duration_seconds || 0)
          || Number(ended?.duration_minutes || 0) * 60
          || elapsedSeconds;
      } catch (error) {
        console.error('Unable to end chat consultation:', error);
        setApiError(error.message || 'Unable to end session on backend. Marked complete locally.');
      }
    }
    socketRef.current?.send(JSON.stringify({ event_type: 'end_chat', payload: { reason: 'completed_by_user' } }));
    socketRef.current?.close();
    setElapsedSeconds(finalDuration);
    setCompletedDuration(finalDuration);
    setIsCompleted(true);
    updateChatSession((currentSession) => ({
      ...currentSession,
      completed: true,
      completedAt: new Date().toISOString(),
      durationSeconds: finalDuration,
    }));
    onConsultationComplete?.(finalDuration, uploadedFiles);
  };

  if (isCompleted) {
    return (
      <ConsultationCompletedScreen
        consultationType="chat"
        consultationId={consultationId}
        doctorId={doctor?.id || doctor?.user_id}
        doctorName={doctorName}
        duration={completedDuration ?? elapsedSeconds}
        reportsCount={uploadedFiles.length}
        onBackToPayment={onBackHome}
        backButtonLabel="Back Home"
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-3 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <header className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
                    {isDoctorView ? 'Doctor Chat Room' : 'Live Chat Consultation'}
                  </h2>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    {isDoctorView ? 'Doctor Panel' : 'Secure Private Chat'}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  {isDoctorView ? (
                    <>
                      <span className="font-semibold text-slate-900">Patient: {patientSummary.name}</span>
                      <span>{patientSummary.concernCategory}</span>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-slate-900">{doctorName}</span>
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700">
                        Verified
                      </span>
                      {doctorSpecialty && <span>{doctorSpecialty}</span>}
                    </>
                  )}
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    {isDoctorView ? 'Doctor online' : 'Online'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm sm:flex sm:flex-wrap sm:items-center sm:justify-end">
              <span className="rounded-xl bg-slate-100 px-3 py-2 font-bold text-slate-700">
                {isDoctorView ? `Consulting: ${patientSummary.name}` : `Patient: ${patientSummary.name}`}
              </span>
              <ConsultationStatusBadge
                doctorJoined={doctorJoined}
                patientJoined={patientJoined}
                isOnHold={false}
                elapsedSeconds={elapsedSeconds}
                role={isDoctorView ? 'doctor' : 'patient'}
              />
              <button
                type="button"
                onClick={() => setShowEndModal(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-2 font-bold text-white transition hover:bg-red-700"
              >
                <X className="h-4 w-4" />
                {isDoctorView ? 'End consultation' : 'End Chat'}
              </button>
            </div>
          </div>
        </header>

        {(isSyncing || apiError) && (
          <div className={`rounded-2xl border px-4 py-3 text-sm font-semibold shadow-sm ${
            apiError ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white text-slate-600'
          }`}>
            {apiError || 'Syncing secure chat session...'}
          </div>
        )}

        {connectionStatus === 'disconnected' && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="text-sm font-semibold">Chat connection lost. Trying to reconnect...</p>
            </div>
            <button
              type="button"
              onClick={reconnectChat}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-amber-700"
            >
              <RefreshCw className="h-4 w-4" />
              Reconnect Chat
            </button>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <main className="flex h-[calc(100vh-220px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 bg-white px-4 py-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                    <Stethoscope className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-slate-950">{roomParticipantName}</h3>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        Verified
                      </span>
                    </div>
                    {roomParticipantSubtitle && <p className="text-sm text-slate-600">{roomParticipantSubtitle}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-700">
                    {connectionStatus}
                  </span>
                  <span className="rounded-full bg-teal-50 px-3 py-1.5 text-teal-700">
                    <Lock className="mr-1 inline h-3.5 w-3.5" />
                    Encrypted
                  </span>
                </div>
              </div>
            </div>

            <div
              ref={messagesScrollRef}
              onScroll={updateMessageScrollIntent}
              className="flex-1 overflow-y-auto overscroll-contain bg-gradient-to-b from-slate-50 to-white px-4 py-5"
            >
              <div className="space-y-4">
                <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-500 shadow-sm">
                  <Shield className="h-3.5 w-3.5 text-teal-700" />
                  This consultation is private and secured.
                </div>

                {messages.length === 0 && (
                  <div className="mx-auto max-w-md rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-6 text-center">
                    <MessageCircle className="mx-auto mb-3 h-8 w-8 text-teal-700" />
                    <p className="text-sm font-bold text-slate-900">
                      {isDoctorView ? 'Patient is ready for chat' : 'Secure chat is ready'}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {isDoctorView
                        ? 'Review the intake details and send your first reply from the composer below.'
                        : 'Doctor has joined. Type your reply below.'}
                    </p>
                  </div>
                )}

                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} viewerRole={viewerRole} />
                ))}

                {isDoctorTyping && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md border border-slate-100 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
                      <div className="flex items-center gap-2">
                        <span>Doctor is typing...</span>
                        <span className="flex gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:120ms]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:240ms]" />
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>

            <div className="border-t border-slate-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap gap-2">
                {(isDoctorView ? doctorQuickReplies : quickReplies).map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    onClick={() => setComposerText(reply)}
                    disabled={isCompleted}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 disabled:opacity-50"
                  >
                    {reply}
                  </button>
                ))}
              </div>

              <div className="flex items-end gap-2">
                <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50">
                  <Paperclip className="h-5 w-5" />
                  <input
                    type="file"
                    multiple
                    onChange={isDoctorView ? handleDoctorFileUpload : handleFileUpload}
                    className="hidden"
                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                  />
                </label>
                <textarea
                  value={composerText}
                  onChange={(event) => setComposerText(event.target.value)}
                  onKeyDown={isDoctorView ? handleDoctorInputKeyDown : handleInputKeyDown}
                  disabled={isCompleted}
                  rows={2}
                  placeholder={isDoctorView ? 'Type your message to patient...' : 'Type your message to doctor...'}
                  className="min-h-11 flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
                <button
                  type="button"
                  onClick={handleSendMessage}
                  disabled={!composerText.trim() || isCompleted}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Send message"
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
              {isDoctorView && (
                <p className="mt-2 px-1 text-xs font-medium text-slate-500">
                  Doctor online · Encrypted and confidential.
                </p>
              )}
              {!isDoctorView && (
                <p className="mt-2 px-1 text-xs font-medium text-slate-500">
                  Doctor online · Encrypted and confidential.
                </p>
              )}
            </div>
          </main>

          <aside className="lg:h-[calc(100vh-220px)] lg:min-h-[520px] lg:overflow-y-auto lg:pr-1">
            <button
              type="button"
              onClick={() => setShowMobileDetails((current) => !current)}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-sm lg:hidden"
            >
              Consultation details
              {showMobileDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            <div className={`${showMobileDetails ? 'block' : 'hidden'} space-y-4 lg:block`}>
              <PatientSummaryPanel
                intakeData={intakeData}
                reports={uploadedFiles}
                patientSummary={patientSummary}
                doctor={doctor}
                sessionStatus={sessionStatus}
                connectionStatus={connectionStatus}
                elapsedSeconds={elapsedSeconds}
              />

              {isDoctorView && (
                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-3 flex items-center gap-2">
                    <PenLine className="h-5 w-5 text-teal-700" />
                    <h3 className="text-base font-bold text-slate-950">Doctor actions</h3>
                  </div>
                  <div className="grid gap-2">
                    {[
                      ['note', 'Write consultation note'],
                      ['prescription', 'Create prescription'],
                      ['followup', 'Recommend follow-up'],
                    ].map(([key, action]) => (
                      <button
                        key={action}
                        type="button"
                        onClick={() => setActiveDoctorAction((current) => current === key ? '' : key)}
                        className={`rounded-xl border px-3 py-2.5 text-left text-sm font-bold transition ${
                          activeDoctorAction === key
                            ? 'border-teal-200 bg-teal-50 text-teal-800'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {action}
                      </button>
                    ))}
                  </div>

                  {activeDoctorAction === 'note' && (
                    <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <textarea
                        value={doctorNoteText}
                        onChange={(event) => setDoctorNoteText(event.target.value)}
                        rows={4}
                        placeholder="Private consultation note for doctor records..."
                        className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                      />
                      <button
                        type="button"
                        onClick={saveDoctorNote}
                        disabled={!doctorNoteText.trim()}
                        className="mt-2 w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Save note
                      </button>
                    </div>
                  )}

                  {activeDoctorAction === 'prescription' && (
                    <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <textarea
                        value={prescriptionText}
                        onChange={(event) => setPrescriptionText(event.target.value)}
                        rows={5}
                        placeholder="Example: Medicine name, dose, timing, duration, precautions..."
                        className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                      />
                      <button
                        type="button"
                        onClick={sendPrescription}
                        disabled={!prescriptionText.trim()}
                        className="mt-2 w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Send prescription
                      </button>
                    </div>
                  )}

                  {activeDoctorAction === 'followup' && (
                    <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <textarea
                        value={followUpText}
                        onChange={(event) => setFollowUpText(event.target.value)}
                        rows={3}
                        placeholder="Follow-up recommendation..."
                        className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                      />
                      <button
                        type="button"
                        onClick={sendFollowUp}
                        disabled={!followUpText.trim()}
                        className="mt-2 w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Send follow-up
                      </button>
                    </div>
                  )}
                </section>
              )}
            </div>
          </aside>
        </div>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Back to payment
          </button>
        )}
      </div>

      {showEndModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowEndModal(false)}
              className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <MessageCircle className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-center text-xl font-bold text-slate-950">End chat consultation?</h3>
            <p className="mt-3 text-center text-sm leading-6 text-slate-600">
              Are you sure you want to end this chat consultation?
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmEndConsultation}
                className="rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-700"
              >
                End Consultation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
