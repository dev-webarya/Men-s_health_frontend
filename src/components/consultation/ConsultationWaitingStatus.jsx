import React, { useEffect, useState } from 'react';
import { Clock, User, Stethoscope, AlertCircle } from 'lucide-react';

/**
 * Consultation Waiting Status Component
 * Shows "Waiting for Doctor" or "Waiting for Patient" based on join status
 * Hides live content until both participants are connected
 */
export function ConsultationWaitingOverlay({
  doctorJoined = false,
  patientJoined = false,
  role = 'patient',
  consultationType = 'audio',
  doctorName = 'Doctor',
  patientName = 'Patient',
}) {
  const [waitingSeconds, setWaitingSeconds] = useState(0);
  const bothJoined = doctorJoined && patientJoined;
  const isDoctorRole = role === 'doctor';

  // Count waiting time
  useEffect(() => {
    if (bothJoined) {
      setWaitingSeconds(0);
      return;
    }

    const timer = setInterval(() => {
      setWaitingSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [bothJoined]);

  // Determine who is waiting
  let waitingFor = 'Doctor';
  if (isDoctorRole && !patientJoined) {
    waitingFor = 'Patient';
  } else if (!isDoctorRole && !doctorJoined) {
    waitingFor = 'Doctor';
  }

  if (bothJoined) {
    return null; // Both joined, no overlay needed
  }

  const consultationTypeLabel = {
    audio: 'Audio',
    video: 'Video',
    chat: 'Chat',
  }[consultationType] || consultationType;

  const waitingIcon = waitingFor === 'Doctor' ? (
    <Stethoscope className="w-8 h-8 text-teal-600" />
  ) : (
    <User className="w-8 h-8 text-teal-600" />
  );

  return (
    <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 px-6 py-8 shadow-lg text-center">
      <div className="flex justify-center mb-4">
        <div className="relative">
          <div className="absolute inset-0 bg-blue-300/20 rounded-full animate-pulse" />
          <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-blue-100">
            {waitingIcon}
          </div>
        </div>
      </div>

      <h3 className="text-xl font-bold text-slate-900 mb-2">
        Waiting for {waitingFor}
      </h3>

      <p className="text-slate-600 text-sm mb-4">
        {waitingFor === 'Doctor'
          ? `Your ${consultationTypeLabel.toLowerCase()} consultation will start as soon as your doctor joins.`
          : `Waiting for your patient to join the ${consultationTypeLabel.toLowerCase()} consultation.`}
      </p>

      <div className="flex items-center justify-center gap-2 text-slate-500 text-xs">
        <Clock className="w-4 h-4" />
        <span>Waiting since {Math.floor(waitingSeconds / 60)}:{String(waitingSeconds % 60).padStart(2, '0')}</span>
      </div>

      <div className="mt-6 pt-6 border-t border-blue-200">
        <p className="text-xs text-slate-600 mb-3">Status</p>
        <div className="flex items-center justify-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-2 rounded-full ${
            patientJoined ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
          }`}>
            <User className="w-4 h-4" />
            <span className="text-xs font-semibold">{patientName} {patientJoined ? '✓' : ''}</span>
          </div>
          <div className={`flex items-center gap-2 px-3 py-2 rounded-full ${
            doctorJoined ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
          }`}>
            <Stethoscope className="w-4 h-4" />
            <span className="text-xs font-semibold">{doctorName} {doctorJoined ? '✓' : ''}</span>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500 mt-4">
        Your {consultationTypeLabel.toLowerCase()} consultation is private and secure.
      </p>
    </div>
  );
}

/**
 * Status Badge Component
 * Shows current consultation status
 */
export function ConsultationStatusBadge({
  doctorJoined = false,
  patientJoined = false,
  isOnHold = false,
  elapsedSeconds = 0,
  role = 'patient',
}) {
  const bothJoined = doctorJoined && patientJoined;

  let statusText = 'Waiting...';
  let statusColor = 'bg-blue-50 text-blue-700';

  if (isOnHold) {
    statusText = 'On Hold';
    statusColor = 'bg-amber-50 text-amber-700';
  } else if (bothJoined) {
    statusText = 'Live Consultation';
    statusColor = 'bg-green-50 text-green-700';
  } else if (role === 'doctor' && !patientJoined) {
    statusText = 'Waiting for Patient';
    statusColor = 'bg-blue-50 text-blue-700';
  } else if (role === 'patient' && !doctorJoined) {
    statusText = 'Waiting for Doctor';
    statusColor = 'bg-blue-50 text-blue-700';
  }

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center gap-2">
      <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusColor}`}>
        {statusText}
      </span>
      {bothJoined && (
        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
          {formatDuration(elapsedSeconds)}
        </span>
      )}
    </div>
  );
}

/**
 * Live Stream Container
 * Shows content only when both participants have joined
 */
export function LiveStreamContainer({
  doctorJoined = false,
  patientJoined = false,
  children,
  fallbackMessage = 'Waiting for both participants to join...',
}) {
  const bothJoined = doctorJoined && patientJoined;

  if (!bothJoined) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center">
        <Clock className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <p className="text-slate-600 text-sm font-medium">{fallbackMessage}</p>
      </div>
    );
  }

  return <>{children}</>;
}
