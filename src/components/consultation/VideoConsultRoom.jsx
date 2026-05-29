import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  FileText,
  Lock,
  Maximize2,
  Mic,
  MicOff,
  PenLine,
  Minimize2,
  Phone,
  RefreshCw,
  Shield,
  Upload,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import ConsultationCompletedScreen from './ConsultationCompletedScreen';
import AttachmentActions from '../common/AttachmentActions';
import { doctorApi, uploadApi, videoConsultationApi } from '../../apis/backendEndpoints';
import { useAuth } from '../../context/AuthContext';
import { createRtcConfiguration, logRtc } from '../../utils/webrtcConfig';

const mockDoctor = {
  name: 'Assigned Doctor',
  specialty: "Men's Health Specialist",
  status: 'Available',
  image: '',
};

const mockPatient = {
  name: 'Private Patient',
  concernCategory: 'Sexual Health',
  duration: '2-4 weeks',
  language: 'English',
  uploadedReports: ['blood-report.pdf', 'previous-prescription.jpg'],
};

function getActionStorageKey(consultationId) {
  return `mh_video_doctor_actions_${consultationId || 'draft'}`;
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

function formatDuration(totalSeconds = 0) {
  const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function findSenderForKind(peer, kind) {
  return (
    peer?.getSenders?.().find((sender) => sender.track?.kind === kind) ||
    peer?.getTransceivers?.().find((transceiver) => (
      transceiver.sender?.track?.kind === kind ||
      transceiver.receiver?.track?.kind === kind ||
      transceiver.receiver?.track?.id === kind
    ))?.sender ||
    null
  );
}

export default function VideoConsultRoom({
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
      name: intakeData?.fullName || intakeData?.aliasName || intakeData?.name || mockPatient.name,
      concernCategory: intakeData?.concernCategory || mockPatient.concernCategory,
      description: intakeData?.description || intakeData?.issueDescription || intakeData?.detail || 'Not shared',
      age: intakeData?.age || '',
      gender: intakeData?.gender || '',
      phone: intakeData?.phoneNumber || intakeData?.phone || '',
      email: intakeData?.email || '',
      duration: intakeData?.duration || mockPatient.duration,
      severity: intakeData?.severity || 'Medium',
      medications: intakeData?.medications || intakeData?.currentMedications || 'None shared',
      allergies: intakeData?.allergies || 'Not shared',
      previousDiagnosis: intakeData?.previousDiagnosis || 'Not shared',
      language: intakeData?.language || mockPatient.language,
      uploadedReports:
        (intakeData?.files?.length ? Array.from(intakeData.files) : null) ||
        intakeData?.uploadedReports ||
        mockPatient.uploadedReports,
    }),
    [intakeData],
  );

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isFaceVisible, setIsFaceVisible] = useState(true);
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [sessionStatus, setSessionStatus] = useState('waiting');
  const [startedAt, setStartedAt] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState(patientSummary.uploadedReports);
  const [isDoctorExpanded, setIsDoctorExpanded] = useState(false);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [completedDuration, setCompletedDuration] = useState(null);
  const [activeDoctorAction, setActiveDoctorAction] = useState('');
  const [doctorNoteText, setDoctorNoteText] = useState('');
  const [prescriptionText, setPrescriptionText] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [doctorActionLog, setDoctorActionLog] = useState(() => readStoredActions(consultationId));
  const [editingActionId, setEditingActionId] = useState(null);
  const [doctorJoined, setDoctorJoined] = useState(false);
  const [patientJoined, setPatientJoined] = useState(false);
  const [editingActionText, setEditingActionText] = useState('');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [hasLocalAudio, setHasLocalAudio] = useState(false);
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [hasRemoteAudio, setHasRemoteAudio] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [isPeerConnected, setIsPeerConnected] = useState(false);
  const [remotePlaybackBlocked, setRemotePlaybackBlocked] = useState(false);
  const [bothUsersPresent, setBothUsersPresent] = useState(false);
  const [roomParticipantCount, setRoomParticipantCount] = useState(0);
  const [socketReady, setSocketReady] = useState(false);
  const [negotiationRequest, setNegotiationRequest] = useState(0);
  const doctorVideoRef = useRef(null);
  const patientVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const sessionInitRef = useRef('');
  const socketRef = useRef(null);
  const authTokenRef = useRef(user?.access_token || getStoredAccessTokenSnapshot());
  const peerRef = useRef(null);
  const makingOfferRef = useRef(false);
  const remoteDescriptionSetRef = useRef(false);
  const pendingIceCandidatesRef = useRef([]);
  const remoteStreamRef = useRef(null);
  const localStreamRef = useRef(null);
  const roomIdRef = useRef('');
  const isLiveRef = useRef(false);
  const isMutedRef = useRef(false);
  const accumulatedCallSecondsRef = useRef(0);
  const activeTimerStartedAtRef = useRef(null);
  const bothParticipantsJoined = doctorJoined && patientJoined;
  const roomReadyForRtc = bothParticipantsJoined || roomParticipantCount >= 2;
  const isLive = roomReadyForRtc && !isCompleted;
  const mediaCallActive = isLive && !isCompleted && isPeerConnected && hasLocalAudio && hasRemoteAudio;
  const joinedCallActive = roomReadyForRtc && !isCompleted;
  const requestNegotiation = useCallback(() => {
    setNegotiationRequest((current) => current + 1);
  }, []);

  const retryRemoteAudioPlayback = useCallback(() => {
    remoteAudioRef.current?.play?.()
      .then(() => setRemotePlaybackBlocked(false))
      .catch(() => {});
  }, []);

  useEffect(() => {
    authTokenRef.current = user?.access_token || authTokenRef.current || getStoredAccessTokenSnapshot();
  }, [user?.access_token]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isLiveRef.current = isLive;
    logRtc('video-webrtc', 'isLive state changed', { isLive, doctorJoined, patientJoined, roomParticipantCount, sessionStatus });
  }, [isLive, doctorJoined, patientJoined, roomParticipantCount, sessionStatus]);

  // Match chat/audio behavior: the consultation is connected when both users are in the room.
  // WebRTC media can still retry independently after the room is connected.
  useEffect(() => {
    if (roomReadyForRtc && !isCompleted) {
      logRtc('video-webrtc', 'Setting room status to CONNECTED', {
        roomReadyForRtc,
        isPeerConnected,
        hasLocalAudio,
        hasLocalVideo,
        hasRemoteAudio,
        hasRemoteVideo,
      });
      setConnectionStatus('connected');
    } else if (roomReadyForRtc && !isCompleted && connectionStatus === 'connected') {
      setConnectionStatus('connecting');
    }
  }, [roomReadyForRtc, connectionStatus, hasLocalAudio, hasLocalVideo, hasRemoteAudio, hasRemoteVideo, isCompleted, isPeerConnected]);

  // Track when both users join
  useEffect(() => {
    if (roomReadyForRtc) {
      logRtc('video-webrtc', 'Both doctor and patient have joined the room');
      setBothUsersPresent(true);
    } else {
      setBothUsersPresent(false);
    }
  }, [roomReadyForRtc]);

  const applySessionState = useCallback((data = {}) => {
    if (typeof data.active_participant_count === 'number') {
      setRoomParticipantCount(data.active_participant_count);
      logRtc('video-webrtc', 'active room participants updated', {
        count: data.active_participant_count,
        roles: data.active_roles,
      });
    }
    if (Array.isArray(data.active_roles)) {
      if (data.active_roles.includes('doctor')) setDoctorJoined(true);
      if (data.active_roles.includes('patient')) setPatientJoined(true);
    }
    const liveRoles = Array.isArray(data.active_roles) ? data.active_roles : [];
    if (typeof data.patient_joined === 'boolean' && !(liveRoles.includes('patient') && data.patient_joined === false)) {
      setPatientJoined(data.patient_joined);
      logRtc('video-webrtc', 'patient joined state updated', data.patient_joined);
    }
    if (typeof data.doctor_joined === 'boolean' && !(liveRoles.includes('doctor') && data.doctor_joined === false)) {
      setDoctorJoined(data.doctor_joined);
      logRtc('video-webrtc', 'doctor joined state updated', data.doctor_joined);
    }
    if (data.session_status) {
      setSessionStatus(data.session_status);
      logRtc('video-webrtc', 'session status updated', data.session_status);
    }
    if (typeof data.patient_connection_status === 'string' || typeof data.doctor_connection_status === 'string') {
      const remoteStatus = isDoctorPanel ? data.patient_connection_status : data.doctor_connection_status;
      if (remoteStatus === 'disconnected') setConnectionStatus('reconnecting');
    }
    if (data.started_at) {
      setStartedAt(data.started_at);
    } else if (data.session_status && !['live', 'in_progress'].includes(String(data.session_status).toLowerCase())) {
      setStartedAt(null);
    }
    if (data.room_id) roomIdRef.current = data.room_id;
    if (data.ended_at || String(data.consultation_status || '').toLowerCase() === 'completed' || String(data.session_status || '').toLowerCase() === 'completed') {
      const endedSeconds = Number(data.elapsed_seconds);
      if (Number.isFinite(endedSeconds)) {
        const safeEndedSeconds = Math.max(0, endedSeconds);
        setElapsedSeconds(safeEndedSeconds);
        setCompletedDuration(safeEndedSeconds);
      }
      setIsCompleted(true);
      setSessionStatus('completed');
      setConnectionStatus('ended');
      activeTimerStartedAtRef.current = null;
    }
  }, [isDoctorPanel]);

  const sendSignal = useCallback((eventType, payload = {}) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      logRtc('video-webrtc', 'signal skipped because socket is not open', { eventType });
      return;
    }
    logRtc('video-webrtc', 'signal sent', { eventType, roomId: roomIdRef.current });
    socket.send(JSON.stringify({
      event_type: eventType,
      room_id: roomIdRef.current,
      payload,
    }));
  }, []);

  const stopLocalVideoTracks = useCallback(() => {
    const streamsToStop = [localStreamRef.current, localStream].filter(Boolean);
    streamsToStop.forEach((stream) => {
      stream.getVideoTracks().forEach((track) => {
        track.stop();
        stream.removeTrack(track);
      });
    });
    const videoSenders = peerRef.current?.getSenders?.().filter((sender) => sender.track?.kind === 'video') || [];
    videoSenders.forEach((sender) => {
      sender.track?.stop();
      sender.replaceTrack(null).catch(() => {});
    });
    const audioTracks = (localStreamRef.current || localStream)?.getAudioTracks?.() || [];
    const nextStream = audioTracks.length ? new MediaStream(audioTracks) : null;
    localStreamRef.current = nextStream;
    setLocalStream(nextStream);
    setIsCameraOn(false);
    setHasLocalVideo(false);
  }, [localStream]);

  const startLocalVideoTrack = useCallback(async () => {
    const baseStream = localStreamRef.current || localStream;
    const cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 24, max: 30 },
      },
      audio: false,
    });
    const [videoTrack] = cameraStream.getVideoTracks();
    if (!videoTrack) throw new Error('Camera track unavailable');
    const nextStream = new MediaStream([
      ...(baseStream?.getAudioTracks?.() || []),
      videoTrack,
    ]);
    localStreamRef.current = nextStream;
    setLocalStream(nextStream);
    const videoSender = findSenderForKind(peerRef.current, 'video');
    if (videoSender) videoSender.replaceTrack(videoTrack).catch(() => {});
    else peerRef.current?.addTrack(videoTrack, nextStream);
    setIsCameraOn(true);
    setHasLocalVideo(true);
    return nextStream;
  }, [localStream]);

  const stopAllLocalMedia = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setIsCameraOn(false);
    setHasLocalAudio(false);
    setHasLocalVideo(false);
  }, []);

  const ensureLocalStream = useCallback(async () => {
    const needsVideo = true;
    const currentStream = localStreamRef.current;
    const hasLiveAudio = currentStream?.getAudioTracks().some((track) => track.readyState === 'live');
    const hasLiveVideo = currentStream?.getVideoTracks().some((track) => track.readyState === 'live');
    if (currentStream && hasLiveAudio && (!needsVideo || hasLiveVideo)) return currentStream;

    try {
      setConnectionStatus('connecting');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: needsVideo
          ? {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 24, max: 30 },
            }
          : false,
        audio: !hasLiveAudio
          ? {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
            }
          : false,
      });
      const nextStream = new MediaStream([
        ...(currentStream?.getAudioTracks() || []),
        ...(currentStream?.getVideoTracks() || []),
        ...stream.getTracks(),
      ]);
      nextStream.getTracks().forEach((track) => {
        track.onended = () => {
          if (track.kind === 'audio') setHasLocalAudio(false);
          if (track.kind === 'video') setHasLocalVideo(false);
          if (track.kind === 'audio') {
            setConnectionStatus('reconnecting');
            sendSignal('connection_lost', { reason: 'audio-track-ended' });
          }
        };
      });
      localStreamRef.current = nextStream;
      setLocalStream(nextStream);
      const liveAudio = nextStream.getAudioTracks().some((track) => track.readyState === 'live');
      const liveVideo = nextStream.getVideoTracks().some((track) => track.readyState === 'live');
      setHasLocalAudio(liveAudio);
      setHasLocalVideo(liveVideo);
      setIsCameraOn(liveVideo);
      return nextStream;
    } catch (error) {
      console.error('Unable to access camera or microphone:', error);
      setConnectionStatus('media_permission_required');
      return null;
    }
  }, [sendSignal]);

  const createPeerConnection = useCallback(async () => {
    if (peerRef.current) return peerRef.current;
    logRtc('video-webrtc', 'creating peer connection', { role, consultationId });
    const peer = new RTCPeerConnection(createRtcConfiguration());
    peerRef.current = peer;

    const stream = await ensureLocalStream();
    const liveTracks = stream?.getTracks().filter((track) => track.readyState === 'live') || [];
    liveTracks.forEach((track) => {
      peer.addTrack(track, stream);
      track.enabled = track.kind === 'audio' ? !isMutedRef.current : true;
      logRtc('video-webrtc', `local ${track.kind} track added`, {
        id: track.id,
        enabled: track.enabled,
        readyState: track.readyState,
      });
    });
    if (!liveTracks.some((track) => track.kind === 'audio')) {
      peer.addTransceiver('audio', { direction: 'recvonly' });
    }
    if (!liveTracks.some((track) => track.kind === 'video')) {
      peer.addTransceiver('video', { direction: 'recvonly' });
    }

    const nextRemoteStream = new MediaStream();
    remoteStreamRef.current = nextRemoteStream;
    setRemoteStream(nextRemoteStream);

    peer.ontrack = (event) => {
      logRtc('video-webrtc', 'remote track received', {
        kind: event.track?.kind,
        id: event.track?.id,
        readyState: event.track?.readyState,
        streams: event.streams?.length || 0,
      });
      if (event.streams?.[0]) {
        remoteStreamRef.current = event.streams[0];
      }
      if (!remoteStreamRef.current) {
        remoteStreamRef.current = new MediaStream();
      }
      const tracks = event.streams?.[0]?.getTracks?.().length ? event.streams[0].getTracks() : [event.track];
      tracks.filter(Boolean).forEach((track) => {
        if (!remoteStreamRef.current.getTracks().some((existingTrack) => existingTrack.id === track.id)) {
          remoteStreamRef.current.addTrack(track);
          logRtc('video-webrtc', `Added remote ${track.kind} track to stream`, track.id);
        }
        track.enabled = true;
        track.onended = () => {
          logRtc('video-webrtc', `Remote ${track.kind} track ended`);
          if (track.kind === 'audio') setHasRemoteAudio(false);
          if (track.kind === 'video') setHasRemoteVideo(false);
          setConnectionStatus('reconnecting');
        };
      });
      const nextStream = remoteStreamRef.current;
      const hasAudio = nextStream.getAudioTracks().some((track) => track.readyState === 'live');
      const hasVideo = nextStream.getVideoTracks().some((track) => track.readyState === 'live');
      
      logRtc('video-webrtc', 'Remote stream updated', {
        audioTracks: nextStream.getAudioTracks().length,
        videoTracks: nextStream.getVideoTracks().length,
        hasLiveAudio: hasAudio,
        hasLiveVideo: hasVideo,
      });
      
      setHasRemoteAudio(hasAudio);
      setHasRemoteVideo(hasVideo);
      setRemoteStream(nextStream);
    };

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        logRtc('video-webrtc', 'local ICE candidate', event.candidate);
        sendSignal('ice_candidate', { candidate: event.candidate });
      }
    };

    peer.oniceconnectionstatechange = () => {
      logRtc('video-webrtc', 'ICE connection state changed', {
        iceConnectionState: peer.iceConnectionState,
        iceGatheringState: peer.iceGatheringState,
      });
      if (['failed', 'disconnected'].includes(peer.iceConnectionState)) {
        setIsPeerConnected(false);
        setConnectionStatus('reconnecting');
        sendSignal('connection_lost', { state: peer.iceConnectionState });
      } else if (peer.iceConnectionState === 'connected' || peer.iceConnectionState === 'completed') {
        logRtc('video-webrtc', 'ICE connection established');
      }
    };

    peer.onsignalingstatechange = () => {
      logRtc('video-webrtc', 'signaling state changed', {
        signalingState: peer.signalingState,
        connectionState: peer.connectionState,
      });
    };

    peer.onconnectionstatechange = () => {
      logRtc('video-webrtc', 'peer connection state changed', peer.connectionState);
      if (['failed', 'disconnected'].includes(peer.connectionState)) {
        setIsPeerConnected(false);
        setConnectionStatus('reconnecting');
        sendSignal('connection_lost', { state: peer.connectionState });
      } else if (peer.connectionState === 'connected') {
        logRtc('video-webrtc', 'WebRTC peer connection established successfully');
        setIsPeerConnected(true);
      } else if (peer.connectionState === 'connecting') {
        setIsPeerConnected(false);
        setConnectionStatus('connecting');
      } else if (peer.connectionState === 'closed') {
        setIsPeerConnected(false);
        setConnectionStatus('ended');
      }
    };

    return peer;
  }, [consultationId, ensureLocalStream, role, sendSignal]);

  const handleSignalEvent = useCallback(async (event) => {
    const payload = event.payload || {};
    const eventType = String(event.event_type || '').replace(/-/g, '_');
    logRtc('video-webrtc', 'socket event received', { eventType, sender: event.sender_id, payload });
    if (['waiting_status', 'consultation_started', 'user_joined', 'participant_joined', 'user_left', 'participant_left', 'user_disconnected'].includes(eventType)) {
      applySessionState(payload);
      
      // Check if both users are now present
      const doctorPresent = typeof payload.doctor_joined === 'boolean' ? payload.doctor_joined : doctorJoined;
      const patientPresent = typeof payload.patient_joined === 'boolean' ? payload.patient_joined : patientJoined;
      const activeCount = Number(payload.active_participant_count || 0);
      
      if ((doctorPresent && patientPresent) || activeCount >= 2 || payload.room_connected) {
        logRtc('video-webrtc', 'BOTH USERS PRESENT - Ready for WebRTC connection');
        setBothUsersPresent(true);
        setRoomParticipantCount((current) => Math.max(current, activeCount || 2));
        setConnectionStatus('connected');
        setSessionStatus((current) => ['completed', 'ended'].includes(String(current || '').toLowerCase()) ? current : 'live');
        if (isDoctorPanel) requestNegotiation();
      }
    }
    if (eventType === 'connection_lost') {
      setIsPeerConnected(false);
      setConnectionStatus('reconnecting');
    }
    if (eventType === 'reconnect') {
      setConnectionStatus('connecting');
    }
    if (eventType === 'consultation_ended' || eventType === 'end_call') {
      const endedConsultation = payload.consultation || payload;
      const endedSeconds = Number(endedConsultation.elapsed_seconds);
      if (Number.isFinite(endedSeconds)) {
        setCompletedDuration(Math.max(0, endedSeconds));
        setElapsedSeconds(Math.max(0, endedSeconds));
      }
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      activeTimerStartedAtRef.current = null;
      stopAllLocalMedia();
      peerRef.current?.close();
      peerRef.current = null;
      setIsPeerConnected(false);
      setHasRemoteAudio(false);
      setHasRemoteVideo(false);
      setRemoteStream(null);
      setSessionStatus('completed');
      setConnectionStatus('ended');
      setIsCompleted(true);
      return;
    }
    const rtcEventType = {
      offer: 'webrtc_offer',
      answer: 'webrtc_answer',
      ice_candidate: 'ice_candidate',
    }[eventType] || eventType;
    if (!['webrtc_offer', 'webrtc_answer', 'ice_candidate'].includes(rtcEventType)) return;

    const peer = await createPeerConnection();
    if (rtcEventType === 'webrtc_offer') {
      const description = payload.description || payload.offer;
      if (!description) {
        logRtc('video-webrtc', 'No offer description in payload');
        return;
      }
      const offerCollision = makingOfferRef.current || peer.signalingState !== 'stable';
      if (offerCollision) {
        logRtc('video-webrtc', 'Offer collision detected, rolling back');
        try {
          await peer.setLocalDescription({ type: 'rollback' });
        } catch (error) {
          console.warn('[video-webrtc] rollback failed, continuing with remote offer', error);
        }
      }
      logRtc('video-webrtc', 'Setting remote offer description');
      await peer.setRemoteDescription(new RTCSessionDescription(description));
      remoteDescriptionSetRef.current = true;
      logRtc('video-webrtc', 'Remote offer set, processing queued ICE candidates', pendingIceCandidatesRef.current.length);
      while (pendingIceCandidatesRef.current.length) {
        await peer.addIceCandidate(pendingIceCandidatesRef.current.shift()).catch(() => {});
      }
      const answer = await peer.createAnswer();
      logRtc('video-webrtc', 'Answer created, setting local description');
      await peer.setLocalDescription(answer);
      logRtc('video-webrtc', 'Sending answer to remote peer');
      sendSignal('webrtc_answer', { description: peer.localDescription });
      return;
    }
    if (rtcEventType === 'webrtc_answer') {
      const description = payload.description || payload.answer;
      if (description && peer.signalingState === 'have-local-offer') {
        logRtc('video-webrtc', 'Setting remote answer description');
        await peer.setRemoteDescription(new RTCSessionDescription(description));
        remoteDescriptionSetRef.current = true;
        logRtc('video-webrtc', 'Remote answer set, processing queued ICE candidates', pendingIceCandidatesRef.current.length);
        while (pendingIceCandidatesRef.current.length) {
          await peer.addIceCandidate(pendingIceCandidatesRef.current.shift()).catch((error) => {
            console.warn('[video-webrtc] queued ICE add failed', error);
          });
        }
      } else {
        logRtc('video-webrtc', 'Skipping answer - invalid signaling state or no description', {
          signalingState: peer.signalingState,
          hasDescription: Boolean(description),
        });
      }
      return;
    }
    if (rtcEventType === 'ice_candidate') {
      const candidate = payload.candidate;
      if (!candidate) return;
      logRtc('video-webrtc', 'remote ICE candidate received', candidate);
      const iceCandidate = new RTCIceCandidate(candidate);
      if (remoteDescriptionSetRef.current) {
        await peer.addIceCandidate(iceCandidate).catch((error) => {
          console.warn('[video-webrtc] ICE add failed', error);
        });
      } else {
        logRtc('video-webrtc', 'remote ICE queued until remote description');
        pendingIceCandidatesRef.current.push(iceCandidate);
      }
    }
  }, [applySessionState, createPeerConnection, isDoctorPanel, requestNegotiation, sendSignal, stopAllLocalMedia]);

  useEffect(() => {
    if (!apiEnabled) {
      setDoctorJoined(true);
      setPatientJoined(true);
      setSessionStatus('live');
      setStartedAt(new Date().toISOString());
      setElapsedSeconds(0);
      ensureLocalStream();
      return undefined;
    }
    if (!consultationId || !apiEnabled) return undefined;
    const initKey = `${consultationId}:${apiEnabled}:${role}:${reconnectAttempt}`;
    if (sessionInitRef.current === initKey) return undefined;
    sessionInitRef.current = initKey;
    let cancelled = false;
    let statusPoll = null;
    const openSession = async () => {
      const authToken = authTokenRef.current;
      const preflight = await videoConsultationApi.getStatus(consultationId, authToken).catch(() => null);
      if (preflight) applySessionState(preflight);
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
        const created = await videoConsultationApi.createSession(consultationId, {}, authToken);
        if (!cancelled) {
          applySessionState(created);
          if (created?.room_id) roomIdRef.current = created.room_id;
        }
      } catch (error) {
        if (error.status !== 400 && error.status !== 404) console.error('Unable to create video session:', error);
      }
      try {
        const joined = await videoConsultationApi.joinSession(consultationId, {}, authToken);
        if (!cancelled) {
          applySessionState(joined);
          const started = await videoConsultationApi.startSession(consultationId, {}, authToken).catch(() => null);
          if (started && !cancelled) applySessionState(started);
          if (joined?.room_id) {
            const url = videoConsultationApi.apiWebsocketUrl(joined.room_id, { token: authToken });
            const socket = new WebSocket(url);
            socketRef.current = socket;
            socket.onopen = () => {
              logRtc('video-webrtc', 'socket connected', { roomId: joined.room_id, role });
              setSocketReady(true);
              setConnectionStatus('connecting');
              if (role === 'doctor') setDoctorJoined(true);
              else setPatientJoined(true);
              socket.send(JSON.stringify({
                event_type: 'join-room',
                room_id: joined.room_id,
                payload: { role, consultation_id: consultationId },
              }));
              if (isDoctorPanel) requestNegotiation();
            };
            socket.onmessage = (event) => {
              try {
                handleSignalEvent(JSON.parse(event.data));
              } catch (error) {
                console.error('Invalid video socket message:', error);
              }
            };
            socket.onclose = (event) => {
              logRtc('video-webrtc', 'socket closed', { code: event.code, reason: event.reason });
              setSocketReady(false);
              setIsPeerConnected(false);
              setConnectionStatus(isCompleted ? 'ended' : 'reconnecting');
            };
            socket.onerror = () => {
              logRtc('video-webrtc', 'socket error');
              setSocketReady(false);
              setIsPeerConnected(false);
              setConnectionStatus('reconnecting');
            };
          }
        }
      } catch (error) {
        if (error.status !== 400 && error.status !== 404) console.error('Unable to join video session:', error);
      }
      statusPoll = window.setInterval(async () => {
        const status = await videoConsultationApi.getStatus(consultationId, authTokenRef.current).catch(() => null);
        if (status && !cancelled) applySessionState(status);
      }, 2500);
      ensureLocalStream();
    };
    openSession();
    return () => {
      logRtc('video-webrtc', 'cleaning video session effect', { consultationId, role });
      cancelled = true;
      if (statusPoll) window.clearInterval(statusPoll);
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({
          event_type: 'user-left',
          room_id: roomIdRef.current,
          payload: { role, consultation_id: consultationId },
        }));
      }
      socketRef.current?.close();
      peerRef.current?.close();
      peerRef.current = null;
      setSocketReady(false);
      setIsPeerConnected(false);
      setHasRemoteAudio(false);
      setHasRemoteVideo(false);
      remoteDescriptionSetRef.current = false;
      pendingIceCandidatesRef.current = [];
    };
  }, [apiEnabled, applySessionState, consultationId, ensureLocalStream, handleSignalEvent, isDoctorPanel, reconnectAttempt, requestNegotiation, role]);

  useEffect(() => {
    if (!joinedCallActive) {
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
  }, [joinedCallActive]);

  useEffect(() => {
    if (!roomReadyForRtc || isCompleted) {
      logRtc('video-webrtc', 'Skipping peer connection creation', { roomReadyForRtc, isCompleted });
      return;
    }
    logRtc('video-webrtc', 'Both users present - Creating peer connection');
    createPeerConnection().catch((error) => {
      console.error('Unable to initialize WebRTC connection:', error);
    });
    if (isDoctorPanel) requestNegotiation();
  }, [roomReadyForRtc, createPeerConnection, isCompleted, isDoctorPanel, requestNegotiation]);

  useEffect(() => {
    if (roomReadyForRtc) return;
    logRtc('video-webrtc', 'Not both users present - cleaning up peer connection');
    peerRef.current?.close();
    peerRef.current = null;
    setIsPeerConnected(false);
    setHasRemoteAudio(false);
    setHasRemoteVideo(false);
    remoteDescriptionSetRef.current = false;
    pendingIceCandidatesRef.current = [];
    remoteStreamRef.current = null;
    setRemoteStream(null);
  }, [roomReadyForRtc]);

  useEffect(() => {
    if (!roomReadyForRtc || !isDoctorPanel || isCompleted || !socketReady) {
      logRtc('video-webrtc', 'Skipping negotiation', { roomReadyForRtc, isDoctorPanel, isCompleted, socketReady });
      return;
    }
    logRtc('video-webrtc', 'Doctor initiating WebRTC negotiation - both users present');
    const negotiate = async () => {
      const peer = await createPeerConnection();
      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
        logRtc('video-webrtc', 'Cannot negotiate - socket not ready');
        requestNegotiation();
        return;
      }
      if (peer.signalingState !== 'stable') {
        logRtc('video-webrtc', 'Cannot negotiate - signaling state not stable', peer.signalingState);
        return;
      }
      try {
        makingOfferRef.current = true;
        logRtc('video-webrtc', 'Creating and sending offer');
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        sendSignal('webrtc_offer', { description: peer.localDescription });
        logRtc('video-webrtc', 'Offer sent successfully');
      } catch (error) {
        console.error('Unable to negotiate video call:', error);
      } finally {
        makingOfferRef.current = false;
      }
    };
    const timer = window.setTimeout(negotiate, 300);
    return () => window.clearTimeout(timer);
  }, [roomReadyForRtc, createPeerConnection, isCompleted, isDoctorPanel, negotiationRequest, requestNegotiation, sendSignal, socketReady]);

  useEffect(() => {
    if (!roomReadyForRtc || !isDoctorPanel || isCompleted || !socketReady || hasRemoteAudio || hasRemoteVideo) {
      return undefined;
    }

    const retryDelays = [1000, 2500, 5000, 8000];
    const timers = retryDelays.map((delay) => window.setTimeout(() => {
      logRtc('video-webrtc', 'retrying WebRTC negotiation', { delay });
      requestNegotiation();
    }, delay));

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [hasRemoteAudio, hasRemoteVideo, isCompleted, isDoctorPanel, requestNegotiation, roomReadyForRtc, socketReady]);

  useEffect(() => {
    if (isDoctorPanel && doctorVideoRef.current && localStream) {
      doctorVideoRef.current.srcObject = localStream;
      doctorVideoRef.current.play?.().catch(() => {});
      logRtc('video-webrtc', 'local doctor stream attached');
    }
    if (!isDoctorPanel && patientVideoRef.current && localStream) {
      patientVideoRef.current.srcObject = localStream;
      patientVideoRef.current.play?.().catch(() => {});
      logRtc('video-webrtc', 'local patient stream attached');
    }
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.muted = true;
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.play?.().catch((error) => {
        console.warn('[video-webrtc] remote muted video preview play failed', error);
      });
      logRtc('video-webrtc', 'remote stream attached', {
        audioTracks: remoteStream.getAudioTracks().length,
        videoTracks: remoteStream.getVideoTracks().length,
      });
    }
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.play?.()
        .then(() => setRemotePlaybackBlocked(false))
        .catch((error) => {
          console.warn('[video-webrtc] remote audio autoplay blocked', error);
          setRemotePlaybackBlocked(true);
        });
    }
  }, [hasRemoteAudio, hasRemoteVideo, isDoctorPanel, isCameraOn, isFaceVisible, localStream, remoteStream]);

  useEffect(() => {
    if (!remotePlaybackBlocked || !remoteStream) return undefined;
    const unlockRemoteAudio = () => retryRemoteAudioPlayback();
    window.addEventListener('pointerdown', unlockRemoteAudio);
    window.addEventListener('keydown', unlockRemoteAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockRemoteAudio);
      window.removeEventListener('keydown', unlockRemoteAudio);
    };
  }, [remotePlaybackBlocked, remoteStream, retryRemoteAudioPlayback]);

  useEffect(() => () => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    peerRef.current?.close();
  }, []);

  useEffect(() => {
    setDoctorActionLog(readStoredActions(consultationId));
    setEditingActionId(null);
    setEditingActionText('');
    accumulatedCallSecondsRef.current = 0;
    activeTimerStartedAtRef.current = null;
    setElapsedSeconds(0);
    setCompletedDuration(null);
  }, [consultationId]);

  const startPatientCamera = async () => {
    const currentStream = localStreamRef.current || localStream;
    if (currentStream && currentStream.getVideoTracks().some((track) => track.readyState === 'live')) {
      setIsCameraOn(true);
      setHasLocalVideo(true);
      setIsFaceVisible(true);
      return currentStream;
    }

    try {
      const stream = await startLocalVideoTrack();
      setIsFaceVisible(true);
      return stream;
    } catch (error) {
      console.error('Unable to reveal patient face:', error);
      alert('Camera permission is required to reveal your face.');
      return null;
    }
  };

  const stopPatientCamera = () => {
    stopLocalVideoTracks();
  };

  const handleRevealFace = () => {
    if (isFaceVisible) {
      stopPatientCamera();
      setIsFaceVisible(false);
      return;
    }

    setShowRevealModal(true);
  };

  const confirmRevealFace = async () => {
    if (consultationId && apiEnabled) {
      try {
        await videoConsultationApi.saveFaceRevealConsent(consultationId, { confirmed: true });
      } catch (error) {
        console.error('Unable to save face reveal consent:', error);
      }
    }
    const stream = await startPatientCamera();
    if (stream) setShowRevealModal(false);
  };

  const handleCameraToggle = async () => {
    retryRemoteAudioPlayback();
    if (isDoctorPanel) {
      if (isCameraOn) {
        stopLocalVideoTracks();
        return;
      }

      if (!localStream) {
        try {
          const stream = await ensureLocalStream();
          if (!stream) throw new Error('Media permission denied');
          if (peerRef.current) {
            stream.getTracks().forEach((track) => {
              const sender = findSenderForKind(peerRef.current, track.kind);
              if (sender) sender.replaceTrack(track).catch(() => {});
              else peerRef.current.addTrack(track, stream);
            });
          }
          setIsCameraOn(true);
          setHasLocalVideo(stream.getVideoTracks().some((track) => track.readyState === 'live'));
        } catch (error) {
          console.error('Unable to access doctor camera or microphone:', error);
          alert('Camera or microphone permission is required to start your doctor video.');
        }
        return;
      }

      try {
        await startLocalVideoTrack();
      } catch (error) {
        console.error('Unable to turn doctor camera on:', error);
        alert('Camera permission is required to turn on your doctor video.');
      }
      return;
    }

    if (!isFaceVisible) {
      setShowRevealModal(true);
      return;
    }

    if (!localStream) {
      await startPatientCamera();
      return;
    }

    const nextCameraState = !isCameraOn;
    if (!nextCameraState) {
      stopLocalVideoTracks();
      return;
    }
    try {
      await startLocalVideoTrack();
    } catch (error) {
      console.error('Unable to turn patient camera on:', error);
      alert('Camera permission is required to turn on your video.');
    }
  };

  const handleMuteToggle = () => {
    retryRemoteAudioPlayback();
    const nextMuteState = !isMuted;
    (localStreamRef.current || localStream)?.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuteState;
    });
    setIsMuted(nextMuteState);
  };

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      const uploaded = [];
      for (const file of files) {
        try {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('folder', `mens-health/appointments/${consultationId || 'video-draft'}`);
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
        } catch (error) {
          console.error('Unable to upload video report:', error);
          uploaded.push(file);
        }
      }
      setUploadedFiles((current) => [...current, ...uploaded]);
    }
    event.target.value = '';
  };

  const confirmEndCall = async () => {
    if (activeTimerStartedAtRef.current) {
      accumulatedCallSecondsRef.current += Math.floor((Date.now() - activeTimerStartedAtRef.current) / 1000);
      activeTimerStartedAtRef.current = null;
      setElapsedSeconds(accumulatedCallSecondsRef.current);
    }
    let finalDuration = accumulatedCallSecondsRef.current || elapsedSeconds;
    sendSignal('consultation-ended', { reason: 'completed' });
    if (consultationId && apiEnabled) {
      try {
        const ended = await videoConsultationApi.endSession(consultationId, { reason: 'completed' }, authTokenRef.current);
        const endedSeconds = Number(ended?.elapsed_seconds);
        if (Number.isFinite(endedSeconds)) finalDuration = Math.max(0, endedSeconds);
      } catch (error) {
        console.error('Unable to end video session:', error);
      }
    }
    stopPatientCamera();
    stopAllLocalMedia();
    peerRef.current?.close();
    peerRef.current = null;
    setIsPeerConnected(false);
    setHasRemoteAudio(false);
    setHasRemoteVideo(false);
    setRemoteStream(null);
    setConnectionStatus('ended');
    setSessionStatus('Consultation ended');
    setShowEndModal(false);
    setElapsedSeconds(finalDuration);
    setCompletedDuration(finalDuration);
    setIsCompleted(true);
    onConsultationComplete?.(finalDuration);
  };

  const rejoinCall = async () => {
    setConnectionStatus('connecting');
    if (consultationId && apiEnabled) {
      try {
        const joined = await videoConsultationApi.rejoinSession(consultationId, {}, authTokenRef.current);
        applySessionState(joined);
      } catch (error) {
        console.error('Unable to rejoin video session:', error);
      }
    }
    peerRef.current?.close();
    peerRef.current = null;
    setIsPeerConnected(false);
    setHasRemoteAudio(false);
    setHasRemoteVideo(false);
    setRemoteStream(null);
    remoteDescriptionSetRef.current = false;
    pendingIceCandidatesRef.current = [];
    setReconnectAttempt((value) => value + 1);
    sendSignal('reconnect', { role, consultation_id: consultationId });
  };

  const recordDoctorAction = async (type, text) => {
    if (!text.trim()) return;
    const nextAction = {
      id: Date.now(),
      type,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    setDoctorActionLog((current) => {
      const nextActions = [nextAction, ...current];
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
        console.error('Unable to save doctor video action:', error);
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

  const waitingStateLabel = () => {
    if (!doctorJoined && !patientJoined) return 'Waiting';
    if (isDoctorPanel) {
      if (patientJoined && !doctorJoined) return 'Patient is waiting';
      if (doctorJoined && !patientJoined) return 'Waiting for patient';
    } else {
      if (doctorJoined && !patientJoined) return 'Doctor is waiting';
      if (patientJoined && !doctorJoined) return 'Waiting for doctor';
    }
    if (roomParticipantCount === 1) return isDoctorPanel ? 'Waiting for patient' : 'Waiting for doctor';
    return 'Waiting';
  };

  const callStateLabel = isCompleted || connectionStatus === 'ended'
    ? 'Call Ended'
    : connectionStatus === 'reconnecting' || connectionStatus === 'disconnected'
      ? 'Reconnecting...'
      : joinedCallActive
        ? 'Connected'
        : waitingStateLabel();

  if (isCompleted) {
    return (
      <ConsultationCompletedScreen
        consultationId={consultationId}
        consultationType="video"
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
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-700">
              <Shield className="h-4 w-4" />
              {isDoctorPanel ? 'Doctor video console' : 'Privacy-first video room'}
              <span className="rounded-full bg-teal-50 px-2 py-1 text-teal-700">
                {isDoctorPanel ? 'Patient video line' : 'Encrypted session'}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-950 sm:text-2xl">
              {isDoctorPanel ? 'Video Consultation Control' : 'Step 3: Consult'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {isDoctorPanel
                ? `Consulting ${patientSummary.name} for ${patientSummary.concernCategory}.`
                : 'Your camera and microphone connect securely for the live consultation.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                mediaCallActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : connectionStatus === 'reconnecting' || connectionStatus === 'disconnected'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Video className="h-4 w-4" />
              {callStateLabel}
            </span>
            {mediaCallActive && (
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                Live Consultation
              </span>
            )}
            <span className="rounded-full bg-slate-100 px-3 py-1.5 font-mono text-xs font-bold text-slate-700">
              {formatDuration(elapsedSeconds)}
            </span>
          </div>
        </div>

        {(connectionStatus === 'disconnected' || connectionStatus === 'reconnecting') && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="text-sm font-semibold">Connection lost. Trying to reconnect...</p>
            </div>
            <button
              type="button"
              onClick={rejoinCall}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-amber-700"
            >
              <RefreshCw className="h-4 w-4" />
              Rejoin Call
            </button>
          </div>
        )}

        <div className="space-y-4">
          <main className="space-y-4">
            <div className={`grid gap-4 ${isDoctorExpanded ? 'xl:grid-cols-[minmax(0,1fr)_300px]' : 'xl:grid-cols-2'}`}>
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white">
                  <div>
                    <p className="text-sm font-bold">{doctor?.name || mockDoctor.name}</p>
                    <p className="text-xs text-slate-300">{doctor?.specialty || mockDoctor.specialty}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
                      Doctor video
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsDoctorExpanded((current) => !current)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                      aria-label={isDoctorExpanded ? 'Shrink doctor video' : 'Expand doctor video'}
                    >
                      {isDoctorExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className={`relative flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 p-6 ${isDoctorExpanded ? 'min-h-[520px]' : 'min-h-[320px]'}`}>
                  {isDoctorPanel && localStream && isCameraOn ? (
                    <video
                      ref={doctorVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="absolute inset-0 h-full w-full scale-x-[-1] object-cover"
                    />
                  ) : !isDoctorPanel && remoteStream && hasRemoteVideo ? (
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-white">
                      <img
                        src={doctor?.image || mockDoctor.image}
                        alt={doctor?.name || mockDoctor.name}
                        className={`${isDoctorExpanded ? 'h-32 w-32' : 'h-24 w-24'} mx-auto rounded-full border-4 border-teal-300/30 object-cover shadow-xl`}
                      />
                      <p className="mt-4 text-lg font-bold">{doctor?.name || mockDoctor.name}</p>
                      <p className="mt-1 text-sm text-teal-100">
                        {isDoctorPanel ? (localStream ? 'Doctor camera is off' : 'Starting doctor camera...') : 'Waiting for doctor video stream...'}
                      </p>
                    </div>
                  )}
                  <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-black/35 px-3 py-1.5 text-xs font-semibold text-white">
                    <Video className="h-4 w-4 text-emerald-300" />
                    {callStateLabel}
                  </div>
                  <div className="absolute bottom-4 right-4 rounded-full bg-black/35 px-3 py-1.5 text-xs font-semibold text-white">
                    {uploadedFiles.length} shared report{uploadedFiles.length === 1 ? '' : 's'}
                  </div>
                </div>
              </section>

              <section className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${isDoctorExpanded ? 'xl:self-start' : ''}`}>
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-slate-950">Patient video</p>
                    <p className="text-xs text-slate-500">Privacy protected by default</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      isFaceVisible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isFaceVisible ? 'Face Visible' : 'Face Hidden'}
                  </span>
                </div>
                <div className={`relative flex items-center justify-center bg-slate-100 p-6 ${isDoctorExpanded ? 'min-h-[240px]' : 'min-h-[320px]'}`}>
                  {isDoctorPanel && remoteStream && hasRemoteVideo ? (
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full min-h-[220px] w-full rounded-2xl bg-slate-900 object-cover"
                    />
                  ) : !isDoctorPanel && isFaceVisible && isCameraOn ? (
                    <video
                      ref={patientVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full min-h-[220px] w-full scale-x-[-1] rounded-2xl bg-slate-900 object-cover"
                    />
                  ) : !isDoctorPanel && isFaceVisible && !isCameraOn ? (
                    <div className="max-w-sm text-center">
                      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm">
                        <CameraOff className="h-9 w-9" />
                      </div>
                      <h3 className="mt-4 text-lg font-bold text-slate-950">Camera is off</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-600">Your face is allowed, but camera video is paused.</p>
                    </div>
                  ) : (
                    <div className="max-w-sm text-center">
                      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm">
                        <Lock className="h-9 w-9" />
                      </div>
                      <h3 className="mt-4 text-lg font-bold text-slate-950">
                        {isDoctorPanel ? 'Patient video hidden' : 'Your face is hidden'}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {isDoctorPanel ? 'The patient has not revealed video yet.' : 'Your face is hidden by default for privacy.'}
                      </p>
                      {!isDoctorPanel && (
                        <button
                          type="button"
                          onClick={handleRevealFace}
                          className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700"
                        >
                          <Camera className="h-4 w-4" />
                          Reveal Face
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </section>
            </div>

            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <button
                type="button"
                onClick={handleMuteToggle}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition ${
                  isMuted ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isMuted ? 'Unmute' : 'Mute'}
              </button>

              <button
                type="button"
                onClick={handleCameraToggle}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200"
              >
                {isCameraOn ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                {isCameraOn ? 'Camera Off' : 'Camera On'}
              </button>

              {!isDoctorPanel && (
                <button
                  type="button"
                  onClick={handleRevealFace}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-50 px-3 py-3 text-sm font-bold text-teal-700 transition hover:bg-teal-100"
                >
                  {isFaceVisible ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                  {isFaceVisible ? 'Hide Face' : 'Reveal Face'}
                </button>
              )}

              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200">
                <Upload className="h-4 w-4" />
                {isDoctorPanel ? 'Attach file' : 'Upload Report'}
                <input type="file" className="sr-only" multiple onChange={handleFileUpload} />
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
          </main>

          <aside className={`grid gap-4 ${isDoctorPanel ? 'lg:grid-cols-[minmax(0,1fr)_420px]' : 'lg:grid-cols-2'}`}>
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-950">Patient details</h3>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {isDoctorPanel ? 'Active' : doctor?.status || mockDoctor.status}
                </span>
              </div>

              <div className="max-h-[520px] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 text-sm">
                {[
                  ['Timer', formatDuration(elapsedSeconds)],
                  ['Connection', callStateLabel],
                  ['Doctor joined', doctorJoined ? 'Yes' : 'No'],
                  ['Patient joined', patientJoined ? 'Yes' : 'No'],
                  ['Peer connected', isPeerConnected ? 'Yes' : 'No'],
                  ['Remote audio', hasRemoteAudio ? 'Yes' : 'No'],
                  ['Remote video', hasRemoteVideo ? 'Yes' : 'No'],
                  ['Payment', 'success'],
                  ['Doctor', doctor?.name || mockDoctor.name],
                  ['Patient', patientSummary.name],
                  ['Concern', patientSummary.concernCategory],
                  ['Description', patientSummary.description],
                  ['Age / Gender', [patientSummary.age, patientSummary.gender].filter(Boolean).join(' / ')],
                  ['Phone', patientSummary.phone],
                  ['Email', patientSummary.email],
                  ['Duration', patientSummary.duration],
                  ['Severity', patientSummary.severity],
                  ['Medication', patientSummary.medications],
                  ['Allergies', patientSummary.allergies],
                  ['Previous diagnosis', patientSummary.previousDiagnosis],
                  ['Language', patientSummary.language],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[155px_minmax(0,1fr)] gap-3 px-3 py-2">
                    <span className="text-xs uppercase tracking-wide text-slate-500">{label}</span>
                    <span className="break-words text-slate-800">{value || 'Not shared'}</span>
                  </div>
                ))}
                <div className="px-3 py-3">
                  <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">Uploaded reports</p>
                  <AttachmentActions files={uploadedFiles} emptyText="No reports uploaded yet." compact />
                </div>
              </div>
            </section>

            {!isDoctorPanel && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-700" />
                <h3 className="text-base font-bold text-slate-950">Shared reports</h3>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                Please upload only relevant medical documents. Sensitive files are stored securely.
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="rounded-xl bg-teal-50 px-3 py-2 text-teal-700">Visible to doctor</div>
                <div className="rounded-xl bg-blue-50 px-3 py-2 text-blue-700">Visible to patient</div>
              </div>
              <div className="mt-3 space-y-2">
                <AttachmentActions files={uploadedFiles} compact />
              </div>
            </section>
            )}

            {isDoctorPanel && (
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-4 lg:self-start">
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
                      className="mt-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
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
                      className="mt-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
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
                      className="mt-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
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

      {showRevealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <Shield className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-center text-xl font-bold text-slate-950">Reveal your face?</h3>
            <p className="mt-3 text-center text-sm leading-6 text-slate-600">
              Your face may become visible to the doctor. Do you want to continue?
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowRevealModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRevealFace}
                className="rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-700"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {showEndModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowEndModal(false)}
              className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Phone className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-center text-xl font-bold text-slate-950">End consultation?</h3>
            <p className="mt-3 text-center text-sm leading-6 text-slate-600">
              Are you sure you want to end this consultation?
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
                End Consultation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
