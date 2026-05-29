import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ConsultationRatingAction from '../../components/common/ConsultationRatingAction';
import { patientApi } from '../../apis/backendEndpoints';
import { useAuth } from '../../context/AuthContext';
import { useConsultationRatings } from '../../context/ConsultationRatingContext';
import {
  buildMessageConsultation,
  formatConsultationType,
} from '../../utils/consultationRatings';
import { openRazorpay } from '../../utils/razorpay';
import ContinueConsultationPanel from './components/ContinueConsultationPanel';
import SimplePagination from './components/SimplePagination';
import {
  QUICK_ACTIONS,
  getConsultationMeta,
} from './patientPanelData';

const FOLLOW_UP_FEES = {
  video: 799,
  audio: 599,
  chat: 499,
  message: 299,
};

function getActualDoctorId(doctor) {
  return doctor?.doctorId || String(doctor?.id || '').split(':')[0];
}

function getDoctorDedupeKey(doctor) {
  const rawId = String(getActualDoctorId(doctor) || '').trim().toLowerCase();
  if (rawId) {
    return `id:${rawId.replace(/^doctor[_-]/, '')}`;
  }
  const rawName = String(doctor?.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return rawName ? `name:${rawName}` : '';
}

function createInitialChatMessages(doctor) {
  if (!doctor) return [];

  return [
    {
      id: `doctor-intro-${doctor.id}`,
      sender: 'doctor',
      text: `${doctor.name} is ready to continue your follow-up. Share what has changed since your last consultation.`,
      timestamp: new Date().toISOString(),
    },
  ];
}

function buildScheduledFollowUpAppointment({
  consultationId,
  selectedDoctor,
  consultationMode,
  selectedDate,
  selectedTime,
  paymentData,
  amount,
  scheduleType = 'Scheduled',
  status = 'upcoming',
}) {
  const modeLabel = formatConsultationType(consultationMode);
  const isInstant = scheduleType === 'Instant';
  const now = new Date();

  return {
    id: consultationId,
    type: modeLabel,
    doctor: selectedDoctor.name,
    doctorId: getActualDoctorId(selectedDoctor),
    specialty: selectedDoctor.specialty,
    concern: `${modeLabel} follow-up`,
    summary: `Follow-up appointment ${isInstant ? 'ready to join' : 'scheduled'} with ${selectedDoctor.name}.`,
    date: selectedDate || now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    time: selectedTime || now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    status,
    amount,
    paymentStatus: 'Paid',
    paymentId: paymentData.paymentId || '',
    privacyMode: 'Alias',
    notificationLabel: isInstant ? 'Consultation ready to join' : 'Scheduled follow-up confirmed',
    scheduleType,
    prepNote: isInstant
      ? 'Open this appointment and join now.'
      : 'Be ready at the selected time. Keep reports or notes nearby if needed.',
    nextStep: isInstant
      ? 'Go to Appointments and click Join Now.'
      : 'Open this appointment from the patient panel at the scheduled time.',
  };
}

export default function PatientDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { consultations, refreshFromStorage, syncConsultation, syncConsultations } = useConsultationRatings();

  const [showContinuePanel, setShowContinuePanel] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [selectedDoctorViewId, setSelectedDoctorViewId] = useState(null);
  const [consultationMode, setConsultationMode] = useState('video');
  const [consultationType, setConsultationType] = useState('instant');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [accessStatus, setAccessStatus] = useState('idle');
  const [consultationActive, setConsultationActive] = useState(false);
  const [activeAction, setActiveAction] = useState('video');
  const [preparedPayload, setPreparedPayload] = useState(null);
  const [paymentError, setPaymentError] = useState('');
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [messageEntries, setMessageEntries] = useState([]);
  const [isDoctorTyping, setIsDoctorTyping] = useState(false);
  const [currentConsultationId, setCurrentConsultationId] = useState(null);
  const [selectedActivityId, setSelectedActivityId] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [loadNotice, setLoadNotice] = useState('');
  const [activityPage, setActivityPage] = useState(1);
  const ACTIVITY_PAGE_SIZE = 5;

  const recentActivity = useMemo(
    () => dashboardData?.recentActivity || consultations.filter((item) => item.status === 'completed'),
    [consultations, dashboardData]
  );
  const paginatedActivity = useMemo(() => {
    const start = (activityPage - 1) * ACTIVITY_PAGE_SIZE;
    return recentActivity.slice(start, start + ACTIVITY_PAGE_SIZE);
  }, [activityPage, recentActivity]);
  const selectedActivity = useMemo(
    () => recentActivity.find((item) => item.id === selectedActivityId) || null,
    [recentActivity, selectedActivityId]
  );

  const previousDoctors = useMemo(() => {
    const doctors = Array.isArray(dashboardData?.previousDoctors) ? dashboardData.previousDoctors : [];
    const seen = new Set();
    return doctors.filter((doctor) => {
      const key = getDoctorDedupeKey(doctor);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [dashboardData]);

  const selectedDoctor = useMemo(
    () => previousDoctors.find((doctor) => doctor.id === selectedDoctorId) || null,
    [previousDoctors, selectedDoctorId]
  );

  const selectedDoctorView = useMemo(
    () => previousDoctors.find((doctor) => doctor.id === selectedDoctorViewId) || null,
    [previousDoctors, selectedDoctorViewId]
  );

  const canContinue = Boolean(
    selectedDoctor
    && consultationMode
    && (
      consultationType === 'scheduled'
        ? selectedDate && selectedTime
        : selectedDoctor.available
    )
  );

  const draftPayload = useMemo(() => {
    if (!selectedDoctor) return null;
    const actualDoctorId = getActualDoctorId(selectedDoctor);

    return {
      patientId: user?.id || '',
      doctorId: actualDoctorId,
      mode: consultationMode,
      type: consultationType,
      date: consultationType === 'scheduled' ? selectedDate : '',
      time: consultationType === 'scheduled' ? selectedTime : '',
      accessStatus: 'free',
      consultationFee: FOLLOW_UP_FEES[consultationMode] || 499,
      platformCharge: 0,
      generateInvoice: false,
    };
  }, [consultationMode, consultationType, selectedDate, selectedDoctor, selectedTime, user?.id]);

  useEffect(() => {
    refreshFromStorage();
  }, [refreshFromStorage]);

  const loadDashboardData = useCallback((onSuccess) => {
    patientApi.getDashboard()
      .then((data) => {
        setDashboardData(data);
        if (Array.isArray(data?.recentActivity)) {
          syncConsultations(data.recentActivity);
        }
        onSuccess?.(data);
      })
      .catch((err) => {
        setLoadNotice(err.message || 'Unable to load dashboard data.');
      });
  }, [syncConsultations]);

  useEffect(() => {
    let active = true;
    loadDashboardData((data) => {
      if (!active) return;
      setDashboardData(data);
    });
    return () => {
      active = false;
    };
  }, [loadDashboardData]);

  useEffect(() => {
    if (!selectedDoctorId && previousDoctors[0]) {
      setSelectedDoctorId(previousDoctors[0].id);
    }
  }, [previousDoctors, selectedDoctorId]);

  const resetInlineFlow = (doctor) => {
    const fallbackMode = doctor?.lastConsultationModeValue || 'video';
    const fallbackType = doctor?.available ? 'instant' : 'scheduled';

    setConsultationMode(fallbackMode);
    setConsultationType(fallbackType);
    setSelectedDate('');
    setSelectedTime('');
    setAccessStatus('idle');
    setConsultationActive(false);
    setActiveAction(fallbackMode);
    setPreparedPayload(null);
    setCurrentConsultationId(null);
    setChatMessages(createInitialChatMessages(doctor));
    setMessageEntries([]);
    setIsDoctorTyping(false);
    setPaymentError('');
    setIsPaymentProcessing(false);
  };

  const handleContinueDoctor = (doctorId) => {
    const doctor = previousDoctors.find((item) => item.id === String(doctorId) || getActualDoctorId(item) === String(doctorId));
    if (!doctor) return;

    setSelectedDoctorId(doctor.id);
    setShowContinuePanel(true);
    resetInlineFlow(doctor);
  };
  useEffect(() => {
    const followDoctorId = location.state?.followDoctorId;
    if (!followDoctorId) return;
    const doctor = previousDoctors.find((item) => item.id === String(followDoctorId) || getActualDoctorId(item) === String(followDoctorId));
    if (!doctor) return;
    setSelectedDoctorId(doctor.id);
    setShowContinuePanel(true);
    resetInlineFlow(doctor);
  }, [location.state, previousDoctors]);

  const resetContinueState = (nextMode = consultationMode) => {
    setAccessStatus('idle');
    setConsultationActive(false);
    setPreparedPayload(null);
    setCurrentConsultationId(null);
    setActiveAction(nextMode);
    setIsDoctorTyping(false);
    setChatMessages(createInitialChatMessages(selectedDoctor));
    setMessageEntries([]);
    setPaymentError('');
    setIsPaymentProcessing(false);
  };

  const handleModeChange = (mode) => {
    setConsultationMode(mode);
    resetContinueState(mode);
  };

  const handleTypeChange = (type) => {
    setConsultationType(type);
    if (type === 'instant') {
      setSelectedDate('');
      setSelectedTime('');
    }
    resetContinueState(consultationMode);
  };

  const handleDateChange = (value) => {
    setSelectedDate(value);
    if (accessStatus === 'ready') {
      resetContinueState(consultationMode);
    }
  };

  const handleTimeChange = (value) => {
    setSelectedTime(value);
    if (accessStatus === 'ready') {
      resetContinueState(consultationMode);
    }
  };

  const saveFollowUpAppointment = async (payload) => {
    try {
      await patientApi.createAppointment(payload);
      setLoadNotice('');
      loadDashboardData();
      return true;
    } catch (error) {
      setLoadNotice(error.message || 'Payment completed, but appointment could not be added. Please try again.');
      return false;
    }
  };

  const completeConsultationAfterPayment = async (paymentData = {}) => {
    if (!selectedDoctor || !draftPayload || !canContinue) return;

    setAccessStatus('ready');
    setPreparedPayload({
      ...draftPayload,
      paymentStatus: 'paid',
      paymentId: paymentData.paymentId || '',
      orderId: paymentData.orderId || '',
    });
    setActiveAction(consultationMode);
    window.localStorage.setItem('patient_continue_consultation_payload', JSON.stringify({
      ...draftPayload,
      paymentStatus: 'paid',
      paymentId: paymentData.paymentId || '',
      orderId: paymentData.orderId || '',
    }));
    setPaymentError('');
    setIsPaymentProcessing(false);

    if (consultationType === 'scheduled') {
      const actualDoctorId = getActualDoctorId(selectedDoctor);
      const consultationId = `scheduled-${actualDoctorId}-${consultationMode}-${Date.now()}`;
      const scheduledAppointment = buildScheduledFollowUpAppointment({
        consultationId,
        selectedDoctor,
        consultationMode,
        selectedDate,
        selectedTime,
        paymentData,
        amount: draftPayload.consultationFee,
      });
      const saved = await saveFollowUpAppointment({
        doctor_id: actualDoctorId,
        doctor_name: selectedDoctor.name,
        concern: scheduledAppointment.concern,
        appointment_type: consultationMode,
        date: selectedDate,
        time: selectedTime,
        notes: scheduledAppointment.summary,
        summary: scheduledAppointment.summary,
        specialty: selectedDoctor.specialty,
        scheduleType: 'Scheduled',
        paymentStatus: 'Paid',
        amount: draftPayload.consultationFee,
        paymentData,
        paymentId: paymentData.paymentId || '',
        orderId: paymentData.orderId || '',
        messageThreadId: consultationId,
      });
      if (!saved) {
        setAccessStatus('idle');
        setPreparedPayload(null);
        setIsPaymentProcessing(false);
        return;
      }
      syncConsultation({
        id: consultationId,
        type: consultationMode,
        doctorId: actualDoctorId,
        doctorName: selectedDoctor.name,
        specialty: selectedDoctor.specialty,
        title: `${formatConsultationType(consultationMode)} follow-up with ${selectedDoctor.name}`,
        status: 'active',
        createdAt: new Date().toISOString(),
        scheduledAt: `${selectedDate} ${selectedTime}`.trim(),
      });
      setCurrentConsultationId(consultationId);
      setConsultationActive(false);
      return;
    }

    const actualDoctorId = getActualDoctorId(selectedDoctor);
    const consultationId = `instant-${actualDoctorId}-${consultationMode}-${Date.now()}`;
    const instantAppointment = buildScheduledFollowUpAppointment({
      consultationId,
      selectedDoctor,
      consultationMode,
      selectedDate: '',
      selectedTime: '',
      paymentData,
      amount: draftPayload.consultationFee,
      scheduleType: 'Instant',
      status: 'active',
    });
    const saved = await saveFollowUpAppointment({
      doctor_id: actualDoctorId,
      doctor_name: selectedDoctor.name,
      concern: instantAppointment.concern,
      appointment_type: consultationMode,
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      notes: instantAppointment.summary,
      summary: instantAppointment.summary,
      specialty: selectedDoctor.specialty,
      scheduleType: 'Instant',
      paymentStatus: 'Paid',
      amount: draftPayload.consultationFee,
      paymentData,
      paymentId: paymentData.paymentId || '',
      orderId: paymentData.orderId || '',
      messageThreadId: consultationId,
    });
    if (!saved) {
      setAccessStatus('idle');
      setPreparedPayload(null);
      setIsPaymentProcessing(false);
      return;
    }
    syncConsultation({
      id: consultationId,
      type: consultationMode,
      doctorId: actualDoctorId,
      doctorName: selectedDoctor.name,
      specialty: selectedDoctor.specialty,
      title: `${formatConsultationType(consultationMode)} follow-up with ${selectedDoctor.name}`,
      status: 'active',
      createdAt: new Date().toISOString(),
    });
    setCurrentConsultationId(consultationId);
    setConsultationActive(false);
  };

  const handleUnlockConsultation = () => {
    if (!selectedDoctor || !draftPayload || !canContinue || isPaymentProcessing) return;

    setPaymentError('');
    setIsPaymentProcessing(true);

    openRazorpay({
      amount: draftPayload.consultationFee,
      doctorName: selectedDoctor.name,
      consultType: formatConsultationType(consultationMode),
      consultationId: `follow-up-${getActualDoctorId(selectedDoctor)}-${consultationMode}-${Date.now()}`,
      doctorId: getActualDoctorId(selectedDoctor),
      customerName: user?.name || 'Patient',
      customerEmail: user?.email || 'patient@demo.com',
      customerPhone: user?.phone || '',
      onSuccess: completeConsultationAfterPayment,
      onDismiss: () => setIsPaymentProcessing(false),
      onError: (error) => {
        setPaymentError(error?.message || 'Payment failed. Please try again.');
        setIsPaymentProcessing(false);
      },
    });
  };

  const createConsultationSession = (mode) => {
    if (!selectedDoctor) return null;

    const actualDoctorId = getActualDoctorId(selectedDoctor);
    const consultationId = `continue-${actualDoctorId}-${mode}-${Date.now()}`;

    syncConsultation({
      id: consultationId,
      type: mode,
      doctorId: actualDoctorId,
      doctorName: selectedDoctor.name,
      specialty: selectedDoctor.specialty,
      title: `${formatConsultationType(mode)} follow-up with ${selectedDoctor.name}`,
        status: 'active',
      createdAt: new Date().toISOString(),
    });

    setCurrentConsultationId(consultationId);
    return consultationId;
  };

  const handleActionChange = (action) => {
    if (consultationActive && action !== activeAction) return;
    setActiveAction(action);
  };

  const handleStartAction = (action) => {
    if (!selectedDoctor || accessStatus !== 'ready') return;

    setActiveAction(action);
    setConsultationActive(true);

    if (!currentConsultationId) {
      createConsultationSession(action);
    }
  };

  const handleEndAction = () => {
    if (!selectedDoctor || !currentConsultationId) {
      setConsultationActive(false);
      return;
    }

    syncConsultation({
      id: currentConsultationId,
      type: activeAction,
      doctorId: getActualDoctorId(selectedDoctor),
      doctorName: selectedDoctor.name,
      specialty: selectedDoctor.specialty,
      title: `${formatConsultationType(activeAction)} follow-up with ${selectedDoctor.name}`,
      status: 'completed',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    });

    setConsultationActive(false);
    setCurrentConsultationId(null);
  };

  const handleSendChatMessage = (text) => {
    if (!selectedDoctor || !text.trim()) return;

    const patientMessage = {
      id: `chat-patient-${Date.now()}`,
      sender: 'patient',
      text,
      timestamp: new Date().toISOString(),
    };

    setChatMessages((prev) => [...prev, patientMessage]);
    setIsDoctorTyping(true);

    window.setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `chat-doctor-${Date.now()}`,
          sender: 'doctor',
          text: `${selectedDoctor.name}: Thanks for the update. I have added this follow-up note and we can continue from here.`,
          timestamp: new Date().toISOString(),
        },
      ]);
      setIsDoctorTyping(false);
    }, 900);
  };

  const handleSendDoctorMessage = async (text) => {
    if (!selectedDoctor || !text.trim()) return;

    try {
      const thread = await patientApi.createMessageThread({
        doctor_id: getActualDoctorId(selectedDoctor),
        doctor_name: selectedDoctor.name,
        concern_category: selectedDoctor.lastConcern || 'Follow-up consultation',
        subject: `Follow-up with ${selectedDoctor.name}`,
        initial_message: text,
      });
      if (thread) {
        syncConsultation(buildMessageConsultation(thread));
      }
    } catch {
      // Keep the inline follow-up usable even if the backend thread sync is temporarily unavailable.
    }

    setMessageEntries((prev) => [
      ...prev,
      {
        id: `message-patient-${Date.now()}`,
        sender: 'patient',
        text,
        timestamp: new Date().toISOString(),
      },
      {
        id: `message-doctor-${Date.now() + 1}`,
        sender: 'doctor',
        text: `${selectedDoctor.name} has received your message. You can keep following up here without leaving the dashboard.`,
        timestamp: new Date(Date.now() + 60000).toISOString(),
      },
    ]);
  };

  return (
    <div className="space-y-8">
      {loadNotice && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
          {loadNotice}
        </div>
      )}
      <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Start Consultation</h2>
          <p className="mt-2 text-sm text-slate-600">
            Choose your consultation mode or continue with a previous doctor.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          {/* Consultation Modes */}
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Consultation Modes</h3>
            <div className="flex flex-row gap-3 sm:gap-4 overflow-x-auto pb-4">
              {QUICK_ACTIONS.map((action) => {
                const meta = getConsultationMeta(action.type);

                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => navigate(action.path)}
                    className="flex-1 rounded-[24px] border border-slate-200 bg-white p-4 sm:p-5 text-left transition-all hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
                  >
                    <div className={`inline-flex rounded-full px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold ${meta.softTone}`}>
                      {action.badge}
                    </div>
                    <h3 className="mt-3 sm:mt-4 text-base sm:text-xl font-bold text-slate-900">{action.label}</h3>
                    <p className="mt-2 sm:mt-3 text-sm sm:text-base leading-relaxed sm:leading-7 text-slate-600 line-clamp-2 sm:line-clamp-none">{action.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Continue With Same Doctor */}
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Continue With Same Doctor</h3>
            {previousDoctors.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                No previous doctor found yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">Doctor</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">Specialty</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">Last Consultation</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">Mode</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">Availability</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previousDoctors.map((doctor) => (
                      <tr key={doctor.id} className="border-t border-slate-200">
                        <td className="px-3 py-2 text-slate-800">{doctor.name}</td>
                        <td className="px-3 py-2 text-slate-700">{doctor.specialty}</td>
                        <td className="px-3 py-2 text-slate-700">{doctor.lastConsultationDate}</td>
                        <td className="px-3 py-2 text-slate-700">{doctor.lastConsultationMode}</td>
                        <td className="px-3 py-2 text-slate-700">{doctor.available ? doctor.availabilityLabel : doctor.nextAvailable}</td>
                        <td className="px-3 py-2">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedDoctorViewId(doctor.id)}
                              className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {selectedDoctorView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <h2 className="text-lg font-semibold text-slate-900">Doctor Profile</h2>
                <button
                  type="button"
                  onClick={() => setSelectedDoctorViewId(null)}
                  className="text-slate-500 hover:text-slate-700"
                >
                  ✕
                </button>
              </div>

              <div className="mt-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{selectedDoctorView.name}</h3>
                  <p className="text-sm text-slate-600 mt-1">{selectedDoctorView.specialty}</p>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm font-semibold text-slate-700">Last Consultation</span>
                    <span className="text-sm text-slate-900">{selectedDoctorView.lastConsultationDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-semibold text-slate-700">Last Mode</span>
                    <span className="text-sm text-slate-900">{selectedDoctorView.lastConsultationMode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-semibold text-slate-700">Status</span>
                    <span className="text-sm text-slate-900">{selectedDoctorView.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-semibold text-slate-700">Availability</span>
                    <span className="text-sm text-slate-900">{selectedDoctorView.available ? selectedDoctorView.availabilityLabel : selectedDoctorView.nextAvailable}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedDoctorViewId(null)}
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <ConsultationRatingAction
                  consultationId={selectedDoctorView.consultationId}
                  buttonClassName="flex-1 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
                  alreadyRatedClassName="flex-1 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDoctorViewId(null);
                    handleContinueDoctor(selectedDoctorView.id);
                  }}
                  className="flex-1 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        )}

      <ContinueConsultationPanel
        doctor={selectedDoctor}
        isOpen={showContinuePanel}
        consultationMode={consultationMode}
        consultationType={consultationType}
        selectedDate={selectedDate}
        selectedTime={selectedTime}
        accessStatus={accessStatus}
          canContinue={canContinue}
          paymentError={paymentError}
          isPaymentProcessing={isPaymentProcessing}
          consultationActive={consultationActive}
          activeAction={activeAction}
          chatMessages={chatMessages}
          messageEntries={messageEntries}
          isDoctorTyping={isDoctorTyping}
          onClose={() => setShowContinuePanel(false)}
          onModeChange={handleModeChange}
          onTypeChange={handleTypeChange}
          onDateChange={handleDateChange}
          onTimeChange={handleTimeChange}
          onUnlockConsultation={handleUnlockConsultation}
          onActionChange={handleActionChange}
          onStartAction={handleStartAction}
          onEndAction={handleEndAction}
          onSendChatMessage={handleSendChatMessage}
          onSendDoctorMessage={handleSendDoctorMessage}
        />
    </div>
  );
}

function DetailRow({ label, value }) {
  const displayValue = value && typeof value === 'object'
    ? value.name || value.label || value.title || value.value || JSON.stringify(value)
    : value;
  return (
    <div className="rounded-md border border-slate-200 p-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm text-slate-800">{displayValue || '-'}</p>
    </div>
  );
}
