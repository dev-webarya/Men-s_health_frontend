import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Headphones,
  Mic,
  MicOff,
  Pause,
  PenLine,
  Phone,
  RefreshCw,
  Shield,
  Speaker,
  Stethoscope,
  Upload,
  User,
  VolumeX,
  Volume2,
} from 'lucide-react';
import ConsultationCompletedScreen from './ConsultationCompletedScreen';
import AttachmentActions from '../common/AttachmentActions';
import { ConsultationStatusBadge } from './ConsultationWaitingStatus';
import { audioConsultationApi, doctorApi, uploadApi } from '../../apis/backendEndpoints';
import { useAuth } from '../../context/AuthContext';
import { createRtcConfiguration, logRtc } from '../../utils/webrtcConfig';

const mockDoctor = {
  name: 'Assigned Doctor',
  specialty: "Men's Health Specialist",
  verified: true,
};

const mockPatient = {
  aliasName: 'Private Patient',
  concernCategory: 'Sexual Health',
  duration: '2-4 weeks',
  language: 'English',
  uploadedReports: ['blood-report.pdf', 'previous-prescription.jpg'],
};

function getActionStorageKey(consultationId) {
  return `mh_audio_doctor_actions_${consultationId || 'draft'}`;
}

function readStoredActions(consultationId) {
  if (typeof window === 'undefined') return [];

  try {
    const stored = window.localStorage.getItem(getActionStorageKey(consultationId));
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredActions(consultationId, actions) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(getActionStorageKey(consultationId), JSON.stringify(actions));
}

function formatDuration(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

function elapsedFrom(startedAt) {
  const startTime = new Date(startedAt || '').getTime();
  if (!Number.isFinite(startTime)) return 0;
  return Math.max(0, Math.floor((Date.now() - startTime) / 1000));
}

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function getStoredAccessTokenSnapshot() {
  if (!canUseStorage()) return '';
  try {
    const session = JSON.parse(window.localStorage.getItem('mh_session') || 'null');
    return session?.user?.access_token || window.localStorage.getItem('access_token') || window.localStorage.getItem('token') || '';
  } catch {
    return window.localStorage.getItem('access_token') || window.localStorage.getItem('token') || '';
  }
}

function normalizeAttachment(file, fallback = 'attachment') {
  if (typeof file === 'string') return { name: file, file_name: file, url: '', file_url: '', download_url: '', type: '', size: 0 };
  const url = file?.url || file?.file_url || file?.download_url || file?.downloadUrl || file?.href || file?.dataUrl || '';
  const name = file?.name || file?.file_name || file?.fileName || file?.filename || fallback;
  return {
    name,
    file_name: file?.file_name || name,
    url,
    file_url: file?.file_url || file?.url || url,
    download_url: file?.download_url || file?.downloadUrl || url,
    type: file?.type || file?.file_type || '',
    size: file?.size || file?.file_size || 0,
    uploaded_by: file?.uploaded_by,
    uploaded_at: file?.uploaded_at,
  };
}

function dedupeAttachments(files = []) {
  const seen = new Set();
  return Array.from(files || []).filter(Boolean).map((file, index) => normalizeAttachment(file, `attachment-${index + 1}`)).filter((file) => {
    const key = file.url || file.file_url || file.download_url || `${file.name}:${file.size}:${file.type}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function ParticipantCard({ type, name, subtitle, status, badge, muted, speaking = false }) {
  const isDoctor = type === 'doctor';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${isDoctor ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-700'}`}>
            {isDoctor ? <Stethoscope className="h-7 w-7" /> : <User className="h-7 w-7" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-slate-950">{name}</h3>
              {badge && (
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${isDoctor ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                  {badge}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${muted ? 'bg-red-50 text-red-700' : status === 'Speaking' ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-700'}`}>
          {muted ? 'Muted' : status}
        </span>
      </div>

      <div className="mt-6 flex items-center justify-center rounded-2xl bg-gradient-to-br from-slate-50 to-teal-50 py-8">
        <div className="relative">
          {speaking && !muted && <span className="absolute inset-0 rounded-full bg-teal-400/25 animate-ping" />}
          <div className={`relative flex h-24 w-24 items-center justify-center rounded-full transition ${
            muted
              ? 'bg-slate-200 text-slate-500'
              : speaking
                ? 'scale-105 bg-teal-600 text-white ring-8 ring-teal-100'
                : 'bg-teal-100 text-teal-700'
          } shadow-lg`}>
            {muted ? <MicOff className="h-9 w-9" /> : <Volume2 className="h-10 w-10" />}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AudioConsultRoom({
  doctor = mockDoctor,
  intakeData = mockPatient,
  consultationId,
  apiEnabled = true,
  onBack,
  onConsultationComplete,
  role = 'patient',
  backLabel = 'Back to payment',
}) {
  const { user } = useAuth();
  const isDoctorPanel = role === 'doctor';
  const patientSummary = useMemo(
    () => ({
      name: intakeData?.useAlias ? intakeData?.aliasName || mockPatient.aliasName : intakeData?.fullName || intakeData?.aliasName || mockPatient.aliasName,
      fullName: intakeData?.fullName || '',
      aliasName: intakeData?.aliasName || '',
      useAlias: Boolean(intakeData?.useAlias),
      phone: intakeData?.phoneNumber || intakeData?.phone || '',
      email: intakeData?.email || '',
      age: intakeData?.age || '',
      dob: intakeData?.dob || '',
      gender: intakeData?.gender || '',
      concernCategory: intakeData?.concernCategory || mockPatient.concernCategory,
      issueTitle: intakeData?.issueTitle || '',
      description: intakeData?.description || intakeData?.detail || '',
      duration: intakeData?.duration || mockPatient.duration,
      severity: intakeData?.severity || 'Medium',
      medications: intakeData?.medications || intakeData?.currentMedications || '',
      allergies: intakeData?.allergies || '',
      previousDiagnosis: intakeData?.previousDiagnosis || '',
      language: intakeData?.language || mockPatient.language,
      consultationType: intakeData?.consultationType || 'instant',
      scheduleDate: intakeData?.scheduleDate || '',
      scheduleTime: intakeData?.scheduleTime || '',
      uploadedReports:
        (intakeData?.files?.length ? Array.from(intakeData.files) : null) ||
        intakeData?.uploadedReports ||
        mockPatient.uploadedReports,
    }),
    [intakeData],
  );

  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isOnHold, setIsOnHold] = useState(false);
  const [doctorJoined, setDoctorJoined] = useState(false);
  const [patientJoined, setPatientJoined] = useState(false);
  const [callState, setCallState] = useState('idle'); // idle, waiting, connected, disconnected
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [sessionStatus, setSessionStatus] = useState('waiting');
  const [startedAt, setStartedAt] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completedDuration, setCompletedDuration] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState(() => dedupeAttachments(patientSummary.uploadedReports));
  const [showEndModal, setShowEndModal] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [remoteSpeaking, setRemoteSpeaking] = useState(false);
  const [remoteStreamReady, setRemoteStreamReady] = useState(0);
  const [hasLocalAudio, setHasLocalAudio] = useState(false);
  const [hasRemoteAudio, setHasRemoteAudio] = useState(false);
  const [isPeerConnected, setIsPeerConnected] = useState(false);
  const [audioPlaybackBlocked, setAudioPlaybackBlocked] = useState(false);
  const [doctorMicMuted, setDoctorMicMuted] = useState(false);
  const [patientMicMuted, setPatientMicMuted] = useState(false);
  const [socketReadyTick, setSocketReadyTick] = useState(0);
  const [activeDoctorAction, setActiveDoctorAction] = useState('');
  const [doctorNoteText, setDoctorNoteText] = useState('');
  const [prescriptionText, setPrescriptionText] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [doctorActionLog, setDoctorActionLog] = useState(() => readStoredActions(consultationId));
  const [editingActionId, setEditingActionId] = useState(null);
  const [editingActionText, setEditingActionText] = useState('');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const sessionInitRef = useRef('');
  const socketRef = useRef(null);
  const authTokenRef = useRef(user?.access_token || getStoredAccessTokenSnapshot());
  const peerRef = useRef(null);
  const makingOfferRef = useRef(false);
  const remoteDescriptionSetRef = useRef(false);
  const pendingIceCandidatesRef = useRef([]);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const handleAudioSignalRef = useRef(null);
  const negotiationAttemptRef = useRef(0);
  const accumulatedCallSecondsRef = useRef(0);
  const activeTimerStartedAtRef = useRef(null);
  const bothParticipantsJoined = doctorJoined && patientJoined;
  const sessionEnded = isCompleted || ['completed', 'ended'].includes(String(sessionStatus || '').toLowerCase());
  const isLive = callState === 'connected' && !sessionEnded;
  const roomConnected = isLive && bothParticipantsJoined;
  const mediaCallActive = roomConnected && !isCompleted && !isOnHold && isPeerConnected && hasLocalAudio && hasRemoteAudio && connectionStatus === 'connected';
  const timerActive = roomConnected && !isCompleted && !isOnHold;

  useEffect(() => {
    authTokenRef.current = user?.access_token || authTokenRef.current || getStoredAccessTokenSnapshot();
  }, [user?.access_token]);

  const applyAudioState = useCallback((data = {}) => {
    if (typeof data.patient_joined === 'boolean') setPatientJoined(data.patient_joined);
    if (typeof data.doctor_joined === 'boolean') setDoctorJoined(data.doctor_joined);
    
    const nextPatientJoined = Boolean(data.patient_joined ?? patientJoined);
    const nextDoctorJoined = Boolean(data.doctor_joined ?? doctorJoined);
    const bothPresent = nextPatientJoined && nextDoctorJoined;
    
    // STATE MACHINE: Strictly enforce state transitions
    if (isCompleted) {
      // Once completed, stay completed
      setCallState('disconnected');
    } else if (bothPresent && !isCompleted) {
      // Both users present AND not completed = room is connected.
      setCallState('connected');
      setConnectionStatus((current) => (
        ['connected', 'reconnecting', 'disconnected'].includes(current) ? current : 'connecting'
      ));
    } else if (bothPresent === false && callState === 'connected') {
      // One user left during active call
      setCallState('waiting');
      setConnectionStatus('reconnecting');
      peerRef.current?.close();
      peerRef.current = null;
      remoteDescriptionSetRef.current = false;
      pendingIceCandidatesRef.current = [];
      remoteStreamRef.current = null;
      setHasRemoteAudio(false);
      setIsPeerConnected(false);
    } else if (!bothPresent && (callState === 'idle' || callState === 'waiting')) {
      // Not both present = waiting for other participant
      if (nextPatientJoined || nextDoctorJoined) {
        setCallState('waiting');
        setConnectionStatus('connecting');
      }
    }
    
    if (typeof data.patient_mic_muted === 'boolean') setPatientMicMuted(data.patient_mic_muted);
    if (typeof data.doctor_mic_muted === 'boolean') setDoctorMicMuted(data.doctor_mic_muted);
    if (typeof data.patient_connection_status === 'string' || typeof data.doctor_connection_status === 'string') {
      const remoteStatus = isDoctorPanel ? data.patient_connection_status : data.doctor_connection_status;
      if (remoteStatus === 'disconnected' && callState === 'connected') {
        setConnectionStatus('reconnecting');
      }
    }
    if (data.session_status) setSessionStatus(data.session_status);
    if (data.started_at) {
      setStartedAt(data.started_at);
    } else if (data.session_status && !['active', 'live', 'in_progress'].includes(String(data.session_status).toLowerCase())) {
      setStartedAt(null);
    }
    if (data.ended_at || String(data.session_status || '').toLowerCase() === 'completed' || String(data.consultation_status || '').toLowerCase() === 'completed') {
      const endedSeconds = Number(data.elapsed_seconds || data.duration_seconds || 0) || Number(data.duration_minutes || 0) * 60 || accumulatedCallSecondsRef.current || 0;
      if (Number.isFinite(endedSeconds)) {
        setElapsedSeconds(Math.max(0, endedSeconds));
        setCompletedDuration(Math.max(0, endedSeconds));
      }
      setIsCompleted(true);
      setSessionStatus('completed');
      setConnectionStatus('ended');
      setCallState('disconnected');
    }
    const nextFiles = data.uploaded_attachments || data.uploadedReports || data.files || data.intake_data?.uploadedReports || data.intake_data?.files;
    if (Array.isArray(nextFiles)) {
      setUploadedFiles((current) => dedupeAttachments([...current, ...nextFiles]));
    }
  }, [isCompleted, isDoctorPanel, callState, patientJoined, doctorJoined]);

  const sendAudioSignal = useCallback((eventType, payload = {}) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({
      event_type: eventType,
      payload,
    }));
  }, []);

  const ensureAudioStream = useCallback(async () => {
    if (localStreamRef.current?.getAudioTracks().some((track) => track.readyState === 'live')) {
      return localStreamRef.current;
    }
    logRtc('audio-webrtc', 'requesting microphone permission', { role, consultationId });
    setConnectionStatus('connecting');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
      video: false,
    });
    logRtc('audio-webrtc', 'microphone stream ready', {
      tracks: stream.getAudioTracks().map((track) => ({ id: track.id, enabled: track.enabled, state: track.readyState })),
    });
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !isMuted;
      track.onended = () => {
        setHasLocalAudio(false);
        setConnectionStatus('disconnected');
        sendAudioSignal('connection_lost', { reason: 'microphone-ended' });
      };
    });
    localStreamRef.current = stream;
    setHasLocalAudio(stream.getAudioTracks().some((track) => track.readyState === 'live'));
    return stream;
  }, [consultationId, isMuted, role, sendAudioSignal]);

  const createAudioPeer = useCallback(async () => {
    if (peerRef.current && peerRef.current.signalingState !== 'closed') return peerRef.current;
    peerRef.current = null;
    logRtc('audio-webrtc', 'creating peer connection', { role, consultationId });
    const peer = new RTCPeerConnection(createRtcConfiguration());
    peerRef.current = peer;
    const stream = await ensureAudioStream();
    const [audioTrack] = stream.getAudioTracks();
    const transceiver = peer.addTransceiver('audio', { direction: 'sendrecv' });
    if (audioTrack) transceiver.sender.replaceTrack(audioTrack).catch(() => {});
    logRtc('audio-webrtc', 'audio transceiver ready', { hasTrack: Boolean(audioTrack) });
    peer.ontrack = (event) => {
      logRtc('audio-webrtc', 'remote track received', {
        kind: event.track?.kind,
        id: event.track?.id,
        streams: event.streams?.length || 0,
      });
      const remoteStream = event.streams?.[0] || new MediaStream([event.track].filter(Boolean));
      if (remoteAudioRef.current && remoteStream) {
        remoteStreamRef.current = remoteStream;
        setRemoteStreamReady((value) => value + 1);
        setHasRemoteAudio(remoteStream.getAudioTracks().some((track) => track.readyState === 'live'));
        remoteStream.getAudioTracks().forEach((track) => {
          track.enabled = true;
          track.onended = () => {
            setHasRemoteAudio(false);
            setConnectionStatus('reconnecting');
          };
        });
        remoteAudioRef.current.srcObject = remoteStream;
        remoteAudioRef.current.muted = !isSpeakerOn;
        remoteAudioRef.current.volume = isSpeakerOn ? 1 : 0;
        remoteAudioRef.current.play?.()
          .then(() => setAudioPlaybackBlocked(false))
          .catch((error) => {
            console.warn('[audio-webrtc] remote audio autoplay blocked', error);
            setAudioPlaybackBlocked(true);
          });
      }
    };
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        logRtc('audio-webrtc', 'local ICE candidate', event.candidate);
        sendAudioSignal('ice_candidate', { candidate: event.candidate });
      }
    };
    peer.oniceconnectionstatechange = () => {
      logRtc('audio-webrtc', 'ICE connection state changed', peer.iceConnectionState);
      if (['failed', 'disconnected'].includes(peer.iceConnectionState)) {
        setIsPeerConnected(false);
        setConnectionStatus('reconnecting');
        sendAudioSignal('connection_lost', { state: peer.iceConnectionState });
      }
    };
    peer.onsignalingstatechange = () => {
      logRtc('audio-webrtc', 'signaling state changed', peer.signalingState);
    };
    peer.onconnectionstatechange = () => {
      logRtc('audio-webrtc', 'peer connection state changed', peer.connectionState);
      if (['failed', 'disconnected'].includes(peer.connectionState)) {
        setIsPeerConnected(false);
        setConnectionStatus('reconnecting');
        sendAudioSignal('connection_lost', { state: peer.connectionState });
      } else if (peer.connectionState === 'connected') {
        setIsPeerConnected(true);
        setConnectionStatus('connected');
      } else if (peer.connectionState === 'connecting') {
        setIsPeerConnected(false);
        setConnectionStatus('connecting');
      } else if (peer.connectionState === 'closed') {
        setIsPeerConnected(false);
        setConnectionStatus('ended');
      }
    };
    return peer;
  }, [consultationId, ensureAudioStream, isSpeakerOn, role, sendAudioSignal]);

  const sendAudioOffer = useCallback(async (reason = 'manual') => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;
    const peer = await createAudioPeer();
    if (!peer) return;
    if (peer.signalingState === 'have-local-offer' && peer.localDescription) {
      logRtc('audio-webrtc', 'resending pending local offer', { reason });
      sendAudioSignal('webrtc_offer', { description: peer.localDescription });
      return;
    }
    if (peer.signalingState !== 'stable') return;
    try {
      makingOfferRef.current = true;
      const offer = await peer.createOffer({ iceRestart: reason.includes('retry') || reason.includes('reset') });
      logRtc('audio-webrtc', 'offer created', { reason });
      await peer.setLocalDescription(offer);
      logRtc('audio-webrtc', 'local offer set', { reason });
      sendAudioSignal('webrtc_offer', { description: peer.localDescription });
    } finally {
      makingOfferRef.current = false;
    }
  }, [createAudioPeer, sendAudioSignal]);

  const resetAudioPeer = useCallback(() => {
    peerRef.current?.close();
    peerRef.current = null;
    remoteDescriptionSetRef.current = false;
    pendingIceCandidatesRef.current = [];
    remoteStreamRef.current = null;
    setHasRemoteAudio(false);
    setIsPeerConnected(false);
  }, []);

  const handleAudioSignal = useCallback(async (message = {}) => {
    const payload = message.payload || {};
    const eventType = String(message.event_type || '').replace(/-/g, '_');
    logRtc('audio-webrtc', 'socket event received', { eventType, sender: message.sender_id });
    
    // Update call state based on server events
    if (['waiting_status', 'consultation_started', 'user_joined', 'user_left', 'user_disconnected'].includes(eventType)) {
      applyAudioState(payload);
      
      // Crucially: Only process WebRTC after consultation-started (both users present)
      if (eventType === 'waiting_status') {
        logRtc('audio-webrtc', 'waiting for other participant', { patient_joined: payload.patient_joined, doctor_joined: payload.doctor_joined });
        return; // Exit early - don't start WebRTC yet
      }
    }
    
    if (eventType === 'mic_muted' || eventType === 'mic_unmuted') {
      const muted = eventType === 'mic_muted';
      if (message.sender_id && isDoctorPanel) setPatientMicMuted(muted);
      if (message.sender_id && !isDoctorPanel) setDoctorMicMuted(muted);
    }
    if (eventType === 'connection_lost') {
      setIsPeerConnected(false);
      setConnectionStatus('reconnecting');
    }
    if (eventType === 'reconnect') {
      setConnectionStatus('connecting');
    }
    if (eventType === 'end_call' || eventType === 'consultation_ended') {
      setIsCompleted(true);
      setConnectionStatus('ended');
      setCallState('disconnected');
      activeTimerStartedAtRef.current = null;
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      peerRef.current?.close();
      socketRef.current?.close();
      return;
    }
    if (eventType === 'attachment_sent') {
      const file = payload.file || payload.attachment || payload;
      setUploadedFiles((current) => dedupeAttachments([...current, file]));
      return;
    }
    if (!['webrtc_offer', 'webrtc_answer', 'ice_candidate', 'offer', 'answer'].includes(eventType)) return;
    
    // CRITICAL: Only proceed with WebRTC if BOTH participants are confirmed connected
    if (!bothParticipantsJoined || callState !== 'connected') {
      logRtc('audio-webrtc', 'ignoring webrtc signal - not both participants', { 
        bothParticipantsJoined, 
        callState,
        patientJoined: patientJoined,
        doctorJoined: doctorJoined
      });
      return;
    }
    
    const peer = await createAudioPeer();
    if (eventType === 'webrtc_offer' || eventType === 'offer') {
      const description = payload.description || payload.offer;
      if (!description) return;
      const offerCollision = makingOfferRef.current || peer.signalingState !== 'stable';
      if (offerCollision) {
        await peer.setLocalDescription({ type: 'rollback' }).catch((error) => {
          console.warn('[audio-webrtc] rollback failed before remote offer:', error);
        });
      }
      logRtc('audio-webrtc', 'offer received');
      await peer.setRemoteDescription(new RTCSessionDescription(description));
      remoteDescriptionSetRef.current = true;
      while (pendingIceCandidatesRef.current.length) {
        await peer.addIceCandidate(pendingIceCandidatesRef.current.shift()).catch((error) => {
          console.warn('[audio-webrtc] queued ICE add failed', error);
        });
      }
      const answer = await peer.createAnswer();
      logRtc('audio-webrtc', 'answer created');
      await peer.setLocalDescription(answer);
      logRtc('audio-webrtc', 'local answer set');
      sendAudioSignal('webrtc_answer', { description: peer.localDescription });
      return;
    }
    if (eventType === 'webrtc_answer' || eventType === 'answer') {
      const description = payload.description || payload.answer;
      if (description && peer.signalingState !== 'stable') {
        logRtc('audio-webrtc', 'answer received');
        await peer.setRemoteDescription(new RTCSessionDescription(description));
        remoteDescriptionSetRef.current = true;
        while (pendingIceCandidatesRef.current.length) {
          await peer.addIceCandidate(pendingIceCandidatesRef.current.shift()).catch((error) => {
            console.warn('[audio-webrtc] queued ICE add failed', error);
          });
        }
      }
      return;
    }
    if (eventType === 'ice_candidate') {
      const candidate = payload.candidate;
      if (!candidate) return;
      logRtc('audio-webrtc', 'remote ICE candidate received', candidate);
      const iceCandidate = new RTCIceCandidate(candidate);
      if (remoteDescriptionSetRef.current) {
        await peer.addIceCandidate(iceCandidate).catch((error) => {
          console.warn('[audio-webrtc] ICE add failed', error);
        });
      } else {
        logRtc('audio-webrtc', 'remote ICE queued until remote description');
        pendingIceCandidatesRef.current.push(iceCandidate);
      }
    }
  }, [applyAudioState, createAudioPeer, sendAudioSignal, bothParticipantsJoined, callState, patientJoined, doctorJoined, isDoctorPanel]);

  useEffect(() => {
    handleAudioSignalRef.current = handleAudioSignal;
  }, [handleAudioSignal]);

  useEffect(() => {
    if (!consultationId || !apiEnabled) return undefined;
    const initKey = `${consultationId}:${apiEnabled}:${isDoctorPanel}:${reconnectAttempt}`;
    if (sessionInitRef.current === initKey) return undefined;
    sessionInitRef.current = initKey;
    let cancelled = false;
    const openSession = async () => {
      const authToken = authTokenRef.current;
      if (!authToken) {
        setConnectionStatus('reconnecting');
        sessionInitRef.current = '';
        return;
      }
      const preflight = await audioConsultationApi.getStatus(consultationId, authToken).catch(() => null);
      if (preflight && !cancelled) applyAudioState(preflight);
      const preflightSessionStatus = String(preflight?.session_status || '').toLowerCase();
      const preflightConsultationStatus = String(preflight?.consultation_status || '').toLowerCase();
      if (preflightSessionStatus === 'completed' || preflightConsultationStatus === 'completed') {
        if (!cancelled) {
          setIsCompleted(true);
          setSessionStatus('Consultation completed');
        }
        return;
      }
      try {
        const created = await audioConsultationApi.createSession(consultationId, {}, authToken);
        if (!cancelled) {
          applyAudioState(created);
        }
      } catch (error) {
        if (error.status !== 400 && error.status !== 404) console.error('Unable to create audio session:', error);
      }
      try {
        const joined = await audioConsultationApi.joinSession(consultationId, {}, authToken);
        if (!cancelled) {
          setCallState('waiting');
          setConnectionStatus('connecting');
          if (joined?.audio_room_id) {
            const socket = new WebSocket(audioConsultationApi.apiWebsocketUrl(joined.audio_room_id, { token: authToken }));
            socketRef.current = socket;
            socket.onopen = () => {
              logRtc('audio-webrtc', 'socket connected', { roomId: joined.audio_room_id, role });
              setConnectionStatus('connecting');
              setSocketReadyTick((value) => value + 1);
              socket.send(JSON.stringify({
                event_type: 'join-room',
                room_id: joined.audio_room_id,
                payload: { role, consultation_id: consultationId },
              }));
            };
            socket.onmessage = (event) => {
              try {
                handleAudioSignalRef.current?.(JSON.parse(event.data));
              } catch (error) {
                console.error('Invalid audio socket event:', error);
              }
            };
            socket.onclose = (event) => {
              logRtc('audio-webrtc', 'socket closed', { code: event.code, reason: event.reason });
              setIsPeerConnected(false);
              setConnectionStatus(isCompleted ? 'ended' : 'reconnecting');
            };
            socket.onerror = () => {
              logRtc('audio-webrtc', 'socket error');
              setIsPeerConnected(false);
              setConnectionStatus('reconnecting');
            };
          }
        }
      } catch (error) {
        if (error.status !== 400 && error.status !== 404) console.error('Unable to join audio session:', error);
      }
    };
    openSession();
    return () => {
      cancelled = true;
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ event_type: 'user-left', payload: { role, consultation_id: consultationId } }));
      }
      socketRef.current?.close();
      peerRef.current?.close();
      peerRef.current = null;
      setIsPeerConnected(false);
      setHasRemoteAudio(false);
      setHasLocalAudio(false);
      remoteDescriptionSetRef.current = false;
      pendingIceCandidatesRef.current = [];
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [apiEnabled, applyAudioState, consultationId, isDoctorPanel, reconnectAttempt, role, user?.access_token]);

  useEffect(() => {
    if (!timerActive) {
      if (activeTimerStartedAtRef.current) {
        accumulatedCallSecondsRef.current += Math.floor((Date.now() - activeTimerStartedAtRef.current) / 1000);
        activeTimerStartedAtRef.current = null;
        setElapsedSeconds(accumulatedCallSecondsRef.current);
      }
      return undefined;
    }

    if (!activeTimerStartedAtRef.current) {
      activeTimerStartedAtRef.current = Date.now();
      setElapsedSeconds(accumulatedCallSecondsRef.current);
    }

    const timer = window.setInterval(() => {
      const currentSegment = Math.floor((Date.now() - activeTimerStartedAtRef.current) / 1000);
      setElapsedSeconds(accumulatedCallSecondsRef.current + currentSegment);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [timerActive]);

  useEffect(() => {
    if (!consultationId || !apiEnabled || isCompleted) return undefined;
    let cancelled = false;
    const syncStatus = async () => {
      try {
        const status = await audioConsultationApi.getStatus(consultationId, authTokenRef.current);
        if (!cancelled) applyAudioState(status);
      } catch (error) {
        if (!cancelled && error.status !== 401) console.warn('Unable to refresh audio consultation status:', error);
      }
    };
    const intervalId = window.setInterval(syncStatus, 2500);
    syncStatus();
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [apiEnabled, applyAudioState, consultationId, isCompleted]);

  useEffect(() => {
    if (!roomConnected || isCompleted) return;
    
    logRtc('audio-webrtc', 'both participants connected, initiating WebRTC', { role, callState });
    createAudioPeer().then(() => {
      if (isDoctorPanel) {
        logRtc('audio-webrtc', 'doctor initiating offer');
        sendAudioOffer('doctor-live').catch((error) => {
          console.error('Doctor failed to send initial offer:', error);
        });
      } else {
        logRtc('audio-webrtc', 'patient waiting for doctor offer');
      }
    }).catch((error) => console.error('Unable to start audio WebRTC:', error));
  }, [createAudioPeer, isCompleted, isDoctorPanel, roomConnected, role, sendAudioOffer]);

  useEffect(() => {
    if (!roomConnected || isCompleted || hasRemoteAudio) return undefined;
    
    logRtc('audio-webrtc', 'scheduling WebRTC renegotiation attempts', { role });
    const retryDelays = isDoctorPanel ? [700, 1800, 3500, 6500] : [2500, 5000, 8000];
    const timers = retryDelays.map((delay) => window.setTimeout(() => {
      negotiationAttemptRef.current += 1;
      logRtc('audio-webrtc', 'attempting renegotiation', { attempt: negotiationAttemptRef.current, delay });
      if (delay >= 6500) resetAudioPeer();
      sendAudioOffer(isDoctorPanel ? `doctor-retry-${delay}` : `patient-fallback-${delay}`).catch((error) => {
        console.error('Unable to renegotiate audio call:', error);
      });
    }, delay));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [hasRemoteAudio, isCompleted, isDoctorPanel, roomConnected, resetAudioPeer, sendAudioOffer]);

  useEffect(() => {
    if (!roomConnected || isCompleted || !localStreamRef.current) {
      setLocalSpeaking(false);
      return undefined;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return undefined;
    const context = new AudioContextClass();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    const source = context.createMediaStreamSource(localStreamRef.current);
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let frameId = 0;
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const average = data.reduce((sum, value) => sum + value, 0) / data.length;
      setLocalSpeaking(!isMuted && average > 12);
      frameId = window.requestAnimationFrame(tick);
    };
    tick();
    return () => {
      window.cancelAnimationFrame(frameId);
      source.disconnect();
      context.close().catch(() => {});
      setLocalSpeaking(false);
    };
  }, [isCompleted, roomConnected, isMuted]);

  useEffect(() => {
    if (!roomConnected || isCompleted || !remoteStreamRef.current) {
      setRemoteSpeaking(false);
      return undefined;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return undefined;
    const context = new AudioContextClass();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    const source = context.createMediaStreamSource(remoteStreamRef.current);
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let frameId = 0;
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const average = data.reduce((sum, value) => sum + value, 0) / data.length;
      setRemoteSpeaking(isSpeakerOn && average > 12);
      frameId = window.requestAnimationFrame(tick);
    };
    tick();
    return () => {
      window.cancelAnimationFrame(frameId);
      source.disconnect();
      context.close().catch(() => {});
      setRemoteSpeaking(false);
    };
  }, [isCompleted, roomConnected, isSpeakerOn, remoteStreamReady]);

  useEffect(() => {
    setDoctorActionLog(readStoredActions(consultationId));
    setEditingActionId(null);
    setEditingActionText('');
    accumulatedCallSecondsRef.current = 0;
    activeTimerStartedAtRef.current = null;
    setElapsedSeconds(0);
    setCompletedDuration(null);
  }, [consultationId]);

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      const uploaded = [];
      for (const file of files) {
        try {
          const formData = new FormData();
          formData.append('file', file);
          if (apiEnabled && consultationId) {
            const result = await audioConsultationApi.uploadAttachment(consultationId, formData, authTokenRef.current);
            const sharedFile = result.file || {
              name: result.attachment_name || file.name,
              file_name: result.attachment_name || file.name,
              url: result.attachment_url,
              file_url: result.attachment_url,
              download_url: result.attachment_url,
              type: result.attachment_type || file.type,
              size: file.size,
            };
            uploaded.push(sharedFile);
          } else {
            formData.append('folder', `mens-health/appointments/${consultationId || 'audio-draft'}`);
            formData.append('doc_type', 'appointment_document');
            const result = await uploadApi.uploadSingleFile(formData);
            uploaded.push({
              name: result.filename || file.name,
              file_name: result.filename || file.name,
              url: result.url,
              file_url: result.url,
              download_url: result.download_url || result.url,
              type: file.type || result.format,
              size: result.size || file.size,
            });
          }
        } catch (error) {
          console.error('Unable to upload audio report:', error);
          uploaded.push(file);
        }
      }
      setUploadedFiles((current) => dedupeAttachments([...current, ...uploaded]));
    }
    event.target.value = '';
  };

  const rejoinAudioCall = async () => {
    setConnectionStatus('connecting');
    if (consultationId && apiEnabled) {
      try {
        await audioConsultationApi.rejoinSession(consultationId, {}, authTokenRef.current);
      } catch (error) {
        console.error('Unable to rejoin audio session:', error);
      }
    }
    peerRef.current?.close();
    peerRef.current = null;
    setIsPeerConnected(false);
    setHasRemoteAudio(false);
    remoteDescriptionSetRef.current = false;
    pendingIceCandidatesRef.current = [];
    setReconnectAttempt((value) => value + 1);
    sendAudioSignal('reconnect', { role, consultation_id: consultationId });
  };

  const updateAudioParticipantState = async (updates) => {
    if (!consultationId || !apiEnabled) return;
    try {
      await audioConsultationApi.updateParticipantState(consultationId, updates, authTokenRef.current);
    } catch (error) {
      console.error('Unable to update audio participant state:', error);
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    sendAudioSignal(nextMuted ? 'mic_muted' : 'mic_unmuted', { role, muted: nextMuted });
    updateAudioParticipantState({ mic_muted: nextMuted, speaker_enabled: isSpeakerOn, connection_status: connectionStatus });
  };

  const toggleSpeaker = () => {
    const nextSpeaker = !isSpeakerOn;
    setIsSpeakerOn(nextSpeaker);
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !nextSpeaker;
      remoteAudioRef.current.volume = nextSpeaker ? 1 : 0;
      if (nextSpeaker) {
        remoteAudioRef.current.play?.().then(() => setAudioPlaybackBlocked(false)).catch(() => setAudioPlaybackBlocked(true));
      }
    }
    updateAudioParticipantState({ mic_muted: isMuted, speaker_enabled: nextSpeaker, connection_status: connectionStatus });
  };

  const enableRemoteAudio = () => {
    if (!remoteAudioRef.current) return;
    remoteAudioRef.current.muted = false;
    remoteAudioRef.current.volume = 1;
    setIsSpeakerOn(true);
    remoteAudioRef.current.play?.().then(() => setAudioPlaybackBlocked(false)).catch((error) => {
      console.warn('[audio-webrtc] unable to resume remote audio playback', error);
      setAudioPlaybackBlocked(true);
    });
  };

  const toggleHold = async () => {
    const nextHold = !isOnHold;
    setIsOnHold(nextHold);
    setSessionStatus(nextHold ? 'on_hold' : (callState === 'connected' ? 'active' : 'in_waiting_room'));
    sendAudioSignal(nextHold ? 'hold_call' : 'resume_call', { role });
    if (consultationId && apiEnabled) {
      try {
        await audioConsultationApi.holdSession(consultationId, { is_on_hold: nextHold }, authTokenRef.current);
      } catch (error) {
        console.error('Unable to update audio hold state:', error);
      }
    }
  };

  const confirmEndCall = async () => {
    if (activeTimerStartedAtRef.current) {
      accumulatedCallSecondsRef.current += Math.floor((Date.now() - activeTimerStartedAtRef.current) / 1000);
      activeTimerStartedAtRef.current = null;
      setElapsedSeconds(accumulatedCallSecondsRef.current);
    }
    if (consultationId && apiEnabled) {
      try {
        const ended = await audioConsultationApi.endSession(consultationId, { reason: 'completed' }, authTokenRef.current);
        const endedSeconds = Number(ended?.elapsed_seconds || ended?.duration_seconds || 0) || Number(ended?.duration_minutes || 0) * 60 || elapsedSeconds;
        setElapsedSeconds(endedSeconds);
        setCompletedDuration(endedSeconds);
        sendAudioSignal('end_call', { consultation: ended });
      } catch (error) {
        console.error('Unable to end audio session:', error);
      }
    }
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    peerRef.current?.close();
    socketRef.current?.close();
    setIsPeerConnected(false);
    setHasLocalAudio(false);
    setHasRemoteAudio(false);
    setConnectionStatus('ended');
    setShowEndModal(false);
    setIsCompleted(true);
    setSessionStatus('Consultation completed');
    onConsultationComplete?.(completedDuration ?? elapsedSeconds);
  };

  const recordDoctorAction = async (type, text) => {
    if (!text.trim()) return;

    setDoctorActionLog((current) => {
      const nextActions = [
        {
        id: Date.now(),
        type,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      },
        ...current,
      ];
      writeStoredActions(consultationId, nextActions);
      return nextActions;
    });
    setActiveDoctorAction('');

    if (isDoctorPanel && consultationId) {
      try {
        if (type === 'Consultation note') {
          await doctorApi.createCallNote(consultationId, { text: text.trim() });
        } else if (type === 'Prescription sent') {
          await doctorApi.createCallPrescription(consultationId, { text: text.trim(), issued: true });
        } else if (type === 'Follow-up recommended') {
          await doctorApi.createCallFollowUp(consultationId, { text: text.trim() });
        }
      } catch (error) {
        console.error('Unable to save doctor audio action:', error);
      }
    }
  };

  const startEditingAction = (action) => {
    setEditingActionId(action.id);
    setEditingActionText(action.text);
  };

  const saveEditedAction = () => {
    if (!editingActionText.trim()) return;

    setDoctorActionLog((current) => {
      const nextActions = current.map((action) => (
        action.id === editingActionId
          ? { ...action, text: editingActionText.trim(), updatedAt: new Date().toISOString() }
          : action
      ));
      writeStoredActions(consultationId, nextActions);
      return nextActions;
    });
    setEditingActionId(null);
    setEditingActionText('');
  };

  const saveDoctorNote = () => {
    recordDoctorAction('Consultation note', doctorNoteText);
  };

  const sendPrescription = () => {
    recordDoctorAction('Prescription sent', prescriptionText);
    setPrescriptionText('');
  };

  const sendFollowUp = () => {
    recordDoctorAction('Follow-up recommended', followUpText);
    setFollowUpText('');
  };

  const headerKicker = isDoctorPanel ? 'Doctor audio console' : 'Audio consultation';
  const headerBadges = isDoctorPanel ? ['Patient line', 'Private call'] : ['Audio Only', 'Privacy-first'];
  const headerTitle = isDoctorPanel ? 'Audio Consultation Control' : 'Step 3: Consult';
  const headerSubtitle = isDoctorPanel
    ? `Consulting ${patientSummary.name} for ${patientSummary.concernCategory}.`
    : 'Voice-only consultation for discreet, secure care.';
  const callStateLabel = isCompleted || connectionStatus === 'ended'
    ? 'Call Ended'
    : !bothParticipantsJoined || callState === 'waiting'
      ? 'Waiting for other participant…'
    : roomConnected && (connectionStatus === 'reconnecting' || connectionStatus === 'disconnected')
      ? 'Reconnecting…'
    : mediaCallActive
      ? 'Live Consultation'
    : roomConnected
      ? 'Connected'
      : 'Connecting…';
  
  // Calculate actual connection status for each participant based on WebRTC state
  const getParticipantStatus = (isLocalParticipant, isThisParticipant) => {
    if (isCompleted || connectionStatus === 'ended') return 'Call Ended';
    
    // If both not joined yet - show waiting message
    if (!bothParticipantsJoined) {
      if (isLocalParticipant) {
        // Show what local user is waiting for
        return isDoctorPanel 
          ? (patientJoined ? 'Waiting for you to join' : 'Waiting for Patient')
          : (doctorJoined ? 'Waiting for you to join' : 'Waiting for Doctor');
      }
      
      // Remote participant - if they haven't joined show Waiting
      if (!isThisParticipant) return 'Waiting for them to join…';
      // If they have joined but other hasn't
      return isDoctorPanel ? 'Waiting for Patient…' : 'Waiting for Doctor…';
    }
    
    // Both participants have joined - now check WebRTC connection state
    if (roomConnected) return 'Connected';
    if (connectionStatus === 'reconnecting' || connectionStatus === 'disconnected') return 'Reconnecting…';
    if (callState === 'connected' && !isPeerConnected) return 'Connecting…';
    if (callState === 'connected' && !hasRemoteAudio) return 'Connecting…';
    
    // Both joined and WebRTC is connected with audio
    return callStateLabel;
  };
  
  const doctorMuted = isDoctorPanel ? isMuted || isOnHold : doctorMicMuted || !doctorJoined || isOnHold;
  const patientMuted = isDoctorPanel ? patientMicMuted || !patientJoined || isOnHold : isMuted || isOnHold;
  const doctorSpeaking = isDoctorPanel ? localSpeaking : remoteSpeaking;
  const patientSpeaking = isDoctorPanel ? remoteSpeaking : localSpeaking;
  const doctorStatus = isDoctorPanel ? getParticipantStatus(true, doctorJoined) : getParticipantStatus(false, doctorJoined);
  const patientStatus = isDoctorPanel ? getParticipantStatus(false, patientJoined) : getParticipantStatus(true, patientJoined);

  if (isCompleted) {
    return (
      <ConsultationCompletedScreen
        consultationId={consultationId}
        consultationType="audio"
        doctorId={doctor?.id || doctor?.user_id}
        doctorName={doctor?.name || mockDoctor.name}
        duration={completedDuration ?? elapsedSeconds}
        reportsCount={uploadedFiles.length}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-3 py-4 sm:px-6 lg:px-8">
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <header className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide text-teal-700">
                <Headphones className="h-4 w-4" />
                {headerKicker}
                <span className="rounded-full bg-teal-50 px-2 py-1 text-teal-700">{headerBadges[0]}</span>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700">{headerBadges[1]}</span>
              </div>
              <h2 className="mt-2 text-xl font-bold text-slate-950 sm:text-2xl">{headerTitle}</h2>
              <p className="mt-1 text-sm text-slate-600">{headerSubtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                callState === 'waiting'
                  ? 'bg-blue-50 text-blue-700'
                : mediaCallActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : connectionStatus === 'reconnecting' || connectionStatus === 'disconnected'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-slate-100 text-slate-700'
              }`}>
                {callStateLabel}
              </span>
              <ConsultationStatusBadge
                doctorJoined={doctorJoined}
                patientJoined={patientJoined}
                isOnHold={isOnHold}
                elapsedSeconds={elapsedSeconds}
                role={isDoctorPanel ? 'doctor' : 'patient'}
              />
            </div>
          </div>
        </header>

        {(connectionStatus === 'disconnected' || connectionStatus === 'reconnecting') && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="text-sm font-semibold">Audio connection lost. Trying to reconnect...</p>
            </div>
            <button
              type="button"
              onClick={rejoinAudioCall}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-amber-700"
            >
              <RefreshCw className="h-4 w-4" />
              Rejoin Audio Call
            </button>
          </div>
        )}

        {audioPlaybackBlocked && (
          <div className="flex flex-col gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-teal-900 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold">Remote audio is connected. Click once to enable playback in this browser.</p>
            <button
              type="button"
              onClick={enableRemoteAudio}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-700"
            >
              <Speaker className="h-4 w-4" />
              Enable audio
            </button>
          </div>
        )}

        <div className="space-y-4">
          <main className="space-y-4">
            <div>
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  <ParticipantCard
                    type="doctor"
                    name={doctor?.name || mockDoctor.name}
                    subtitle={doctor?.specialty || mockDoctor.specialty}
                    badge={isDoctorPanel ? 'You' : doctor?.verified === false ? null : 'Verified'}
                    status={doctorMuted ? 'Muted' : doctorSpeaking ? 'Speaking' : doctorStatus}
                    muted={doctorMuted}
                    speaking={doctorSpeaking}
                  />
                  <ParticipantCard
                    type="patient"
                    name={patientSummary.name}
                    subtitle={isDoctorPanel ? 'Patient audio line' : 'Private patient audio line'}
                    badge={isDoctorPanel ? 'Patient' : 'Audio Only'}
                    status={patientMuted ? 'Muted' : patientSpeaking ? 'Speaking' : patientStatus}
                    muted={patientMuted}
                    speaking={patientSpeaking}
                  />
                </div>

                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition ${
                        isMuted ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      {isMuted ? (isDoctorPanel ? 'Unmute my mic' : 'Unmute') : (isDoctorPanel ? 'Mute my mic' : 'Mute')}
                    </button>
                    <button
                      type="button"
                      onClick={toggleSpeaker}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200"
                    >
                      {isSpeakerOn ? <Speaker className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                      {isSpeakerOn ? 'Speaker off' : 'Speaker on'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleHold}
                      disabled={!mediaCallActive && !isOnHold}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-50 px-3 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                    >
                      <Pause className="h-4 w-4" />
                      {isOnHold ? 'Resume patient' : isDoctorPanel ? 'Hold patient' : 'Hold Call'}
                    </button>
                    <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200">
                      <Upload className="h-4 w-4" />
                      {isDoctorPanel ? 'Attach note file' : 'Upload Report'}
                      <input type="file" multiple className="sr-only" onChange={handleFileUpload} accept=".jpg,.jpeg,.png,.pdf,.doc,.docx" />
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowEndModal(true)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-3 text-sm font-bold text-white transition hover:bg-red-700"
                    >
                      <Phone className="h-4 w-4" />
                      {isDoctorPanel ? 'End consultation' : 'End Call'}
                    </button>
                  </div>
                </section>
              </>
            </div>
          </main>

          <aside className={`grid gap-4 ${isDoctorPanel ? 'lg:grid-cols-[minmax(0,1fr)_420px]' : 'lg:grid-cols-2'}`}>
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-950">
                  {isDoctorPanel ? 'Patient summary' : 'Consultation details'}
                </h3>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${mediaCallActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                  {callStateLabel}
                </span>
              </div>
              <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 text-sm">
                {[
                  ['Patient', patientSummary.name],
                  ['Full name', patientSummary.fullName],
                  ['Alias', patientSummary.useAlias ? patientSummary.aliasName : 'No alias used'],
                  ['Phone', patientSummary.phone],
                  ['Email', patientSummary.email],
                  ['Age', patientSummary.age],
                  ['DOB', patientSummary.dob],
                  ['Gender', patientSummary.gender],
                  ['Concern', patientSummary.concernCategory],
                  ['Issue title', patientSummary.issueTitle],
                  ['Description', patientSummary.description],
                  ['Duration', patientSummary.duration],
                  ['Severity', patientSummary.severity],
                  ['Medication', patientSummary.medications || 'None shared'],
                  ['Allergies', patientSummary.allergies || 'Not shared'],
                  ['Previous diagnosis', patientSummary.previousDiagnosis || 'Not shared'],
                  ['Language', patientSummary.language],
                  ['Consultation type', patientSummary.consultationType === 'scheduled' ? 'Scheduled' : 'Instant'],
                  ['Schedule date', patientSummary.scheduleDate],
                  ['Schedule time', patientSummary.scheduleTime],
                  ['Doctor', doctor?.name || mockDoctor.name],
                  ['Timer', formatDuration(elapsedSeconds)],
                  ['Status', callStateLabel],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 px-3 py-2">
                    <span className="text-xs uppercase tracking-wide text-slate-500">{label}</span>
                    <span className="break-words text-slate-800">{value || 'Not shared'}</span>
                  </div>
                ))}
              </div>

            </section>

            <div className="space-y-4 self-start">
              {isDoctorPanel && (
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

                  {doctorActionLog.length > 0 && (
                    <div className="mt-3 rounded-xl border border-slate-100 bg-white">
                      {doctorActionLog.map((action) => (
                        <div key={action.id} className="border-b border-slate-100 px-3 py-2 last:border-b-0">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-xs font-bold uppercase tracking-wide text-teal-700">{action.type}</p>
                            <button
                              type="button"
                              onClick={() => startEditingAction(action)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                            >
                              Edit
                            </button>
                          </div>
                          {editingActionId === action.id ? (
                            <div className="mt-2">
                              <textarea
                                value={editingActionText}
                                onChange={(event) => setEditingActionText(event.target.value)}
                                rows={4}
                                className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                              />
                              <div className="mt-2 flex gap-2">
                                <button
                                  type="button"
                                  onClick={saveEditedAction}
                                  disabled={!editingActionText.trim()}
                                  className="rounded-lg bg-teal-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingActionId(null);
                                    setEditingActionText('');
                                  }}
                                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-slate-700">{action.text}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-700" />
                <h3 className="text-base font-bold text-slate-950">
                  {isDoctorPanel ? 'Patient reports' : 'Uploaded reports'}
                </h3>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                {isDoctorPanel
                  ? 'Review patient-uploaded documents before advising. Sensitive files are stored securely.'
                  : 'Please upload only relevant medical documents. Sensitive files are stored securely.'}
              </div>
              <div className="mt-3 space-y-2">
                <AttachmentActions files={uploadedFiles} compact />
              </div>
            </section>
            </div>
          </aside>
        </div>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            {backLabel}
          </button>
        )}
      </div>

      {showEndModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Phone className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-center text-xl font-bold text-slate-950">
              {isDoctorPanel ? 'End consultation for this patient?' : 'End audio consultation?'}
            </h3>
            <p className="mt-3 text-center text-sm leading-6 text-slate-600">
              {isDoctorPanel
                ? 'This will close the active audio room and mark the consultation completed.'
                : 'Are you sure you want to end this audio consultation?'}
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
                onClick={confirmEndCall}
                className="rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-700"
              >
                {isDoctorPanel ? 'End for patient' : 'End Consultation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
