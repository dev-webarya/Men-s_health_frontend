import React, { useState, useEffect } from 'react';
import { Clock, Users, Video, Phone, MessageSquare, X, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export default function ConsultationWaitingScreen({
  consultationType,
  doctor,
  consultationId,
  onDoctorJoined,
  onDoctorDeclined,
  onTimeout,
  onCancel,
}) {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [status, setStatus] = useState('waiting'); // waiting, connecting, declined, timeout
  const [showDeclineModal, setShowDeclineModal] = useState(false);

  // Timer for elapsed time
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-timeout after 5 minutes (300 seconds)
  useEffect(() => {
    const timeoutTimer = setTimeout(() => {
      if (status === 'waiting') {
        setStatus('timeout');
        onTimeout?.();
      }
    }, 300000); // 5 minutes
    return () => clearTimeout(timeoutTimer);
  }, [status, onTimeout]);

  // Simulate doctor joining after 3 seconds (for demo)
  // In production, this would be replaced with WebSocket/polling logic
  useEffect(() => {
    const joinTimer = setTimeout(() => {
      if (status === 'waiting') {
        setStatus('connecting');
        setTimeout(() => {
          onDoctorJoined?.();
        }, 2000);
      }
    }, 3000);
    return () => clearTimeout(joinTimer);
  }, [status, onDoctorJoined]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const getIcon = () => {
    switch (consultationType) {
      case 'video':
        return <Video className="w-8 h-8" />;
      case 'audio':
        return <Phone className="w-8 h-8" />;
      case 'chat':
        return <MessageSquare className="w-8 h-8" />;
      default:
        return <Users className="w-8 h-8" />;
    }
  };

  const getStatusMessage = () => {
    switch (status) {
      case 'waiting':
        return 'Waiting for doctor to join...';
      case 'connecting':
        return 'Doctor is connecting...';
      case 'declined':
        return 'Doctor declined the consultation';
      case 'timeout':
        return 'Consultation timed out';
      default:
        return 'Waiting...';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'waiting':
        return 'text-[#00b8a7]';
      case 'connecting':
        return 'text-blue-600';
      case 'declined':
        return 'text-red-600';
      case 'timeout':
        return 'text-orange-600';
      default:
        return 'text-[#00b8a7]';
    }
  };

  if (status === 'declined') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Consultation Declined</h2>
            <p className="text-gray-600 mb-6">
              The doctor is unable to take this consultation at this time. Please try again later or choose a different doctor.
            </p>
            <div className="flex gap-3">
              <button
                onClick={onCancel}
                className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
              >
                Go Back
              </button>
              <button
                onClick={() => window.location.reload()}
                className="flex-1 px-6 py-3 bg-[#00b8a7] text-white rounded-xl font-semibold hover:bg-[#00897b] transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'timeout') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-orange-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Consultation Timed Out</h2>
            <p className="text-gray-600 mb-6">
              The doctor did not join within the expected time. Please try again later or contact support.
            </p>
            <div className="flex gap-3">
              <button
                onClick={onCancel}
                className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
              >
                Go Back
              </button>
              <button
                onClick={() => window.location.reload()}
                className="flex-1 px-6 py-3 bg-[#00b8a7] text-white rounded-xl font-semibold hover:bg-[#00897b] transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center px-4">
      <div className="max-w-2xl w-full">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#00b8a7] to-emerald-600 p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                  {getIcon()}
                </div>
                <div>
                  <h2 className="text-xl font-bold">Waiting Room</h2>
                  <p className="text-white/80 text-sm">{consultationType.charAt(0).toUpperCase() + consultationType.slice(1)} Consultation</p>
                </div>
              </div>
              <button
                onClick={onCancel}
                className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Timer */}
            <div className="flex items-center gap-2 text-white/90">
              <Clock className="w-4 h-4" />
              <span className="font-mono text-lg">{formatTime(elapsedTime)}</span>
            </div>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* Doctor Info */}
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
              <img
                src={doctor?.image || 'https://via.placeholder.com/80'}
                alt={doctor?.name || 'Doctor'}
                className="w-20 h-20 rounded-xl object-cover"
              />
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900">{doctor?.name || 'Assigned Doctor'}</h3>
                <p className="text-gray-600 text-sm">{doctor?.specialty || "Men's Health Specialist"}</p>
                <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    Available
                  </span>
                  <span>•</span>
                  <span>{doctor?.waitTime || '< 5 min'}</span>
                </div>
              </div>
            </div>

            {/* Status */}
            <div className="text-center mb-8">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${getStatusColor()} bg-opacity-10 ${status === 'waiting' ? 'bg-[#00b8a7]/10' : status === 'connecting' ? 'bg-blue-100' : ''}`}>
                {status === 'waiting' && (
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-[#00b8a7] rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-[#00b8a7] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-[#00b8a7] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                )}
                {status === 'connecting' && (
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                )}
                <span className="font-medium">{getStatusMessage()}</span>
              </div>
            </div>

            {/* Tips */}
            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#00b8a7]" />
                Tips while waiting
              </h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-[#00b8a7] mt-0.5">•</span>
                  <span>Ensure your camera/microphone permissions are enabled</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#00b8a7] mt-0.5">•</span>
                  <span>Find a quiet, well-lit space for the consultation</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#00b8a7] mt-0.5">•</span>
                  <span>Have your medical reports ready if needed</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#00b8a7] mt-0.5">•</span>
                  <span>Stay on this page - the doctor will join automatically</span>
                </li>
              </ul>
            </div>

            {/* Cancel Button */}
            <button
              onClick={() => setShowDeclineModal(true)}
              className="w-full px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
            >
              Cancel Consultation
            </button>
          </div>
        </div>

        {/* Decline Confirmation Modal */}
        {showDeclineModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Cancel Consultation?</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to cancel? You may need to book again.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeclineModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
                >
                  No, Keep Waiting
                </button>
                <button
                  onClick={() => {
                    setShowDeclineModal(false);
                    onCancel?.();
                  }}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700"
                >
                  Yes, Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
