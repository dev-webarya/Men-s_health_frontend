import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ConsultationRatingAction from '../../components/common/ConsultationRatingAction';
import { useAuth } from '../../context/AuthContext';
import { useConsultationRatings } from '../../context/ConsultationRatingContext';
import {
  buildMessageConsultation,
  formatConsultationType,
} from '../../utils/consultationRatings';
import ContinueConsultationPanel from './components/ContinueConsultationPanel';
import SimplePagination from './components/SimplePagination';
import {
  PATIENT_DOCTOR_DIRECTORY,
  QUICK_ACTIONS,
  appendThreadMessage,
  createMessageThread,
  getConsultationMeta,
  getStoredThreads,
} from './patientPanelData';

function formatDisplayDate(value) {
  if (!value) return 'Recently';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getConsultationTimestamp(item) {
  const rawValue = item?.completedAt || item?.createdAt || '';
  const timestamp = new Date(rawValue).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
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

export default function PatientDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { consultations, refreshFromStorage, syncConsultation } = useConsultationRatings();

  const [showContinuePanel, setShowContinuePanel] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [consultationMode, setConsultationMode] = useState('video');
  const [consultationType, setConsultationType] = useState('instant');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [accessStatus, setAccessStatus] = useState('idle');
  const [consultationActive, setConsultationActive] = useState(false);
  const [activeAction, setActiveAction] = useState('video');
  const [preparedPayload, setPreparedPayload] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [messageEntries, setMessageEntries] = useState([]);
  const [isDoctorTyping, setIsDoctorTyping] = useState(false);
  const [currentConsultationId, setCurrentConsultationId] = useState(null);
  const [selectedActivityId, setSelectedActivityId] = useState(null);
  const [selectedDoctorViewId, setSelectedDoctorViewId] = useState(null);
  const [activityPage, setActivityPage] = useState(1);
  const ACTIVITY_PAGE_SIZE = 5;

  const recentActivity = useMemo(
    () => consultations.filter((item) => item.status === 'completed'),
    [consultations]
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
    const seenDoctorIds = new Set();

    return consultations
      .filter((item) => item?.doctorId && item?.doctorName)
      .sort((left, right) => getConsultationTimestamp(right) - getConsultationTimestamp(left))
      .filter((item) => {
        const doctorId = String(item.doctorId);
        if (seenDoctorIds.has(doctorId)) return false;
        seenDoctorIds.add(doctorId);
        return true;
      })
      .map((item, index) => {
        const doctorId = String(item.doctorId);
        const directoryDoctor = PATIENT_DOCTOR_DIRECTORY[doctorId] || {};
        const normalizedMode = String(item.type || '').trim().toLowerCase();

        return {
          id: doctorId,
          name: item.doctorName,
          specialty: item.specialty || directoryDoctor.specialty || 'Verified specialist',
          lastConsultationDate: formatDisplayDate(item.completedAt || item.createdAt),
          lastConsultationMode: formatConsultationType(normalizedMode),
          lastConsultationModeValue: ['video', 'audio', 'chat'].includes(normalizedMode) ? normalizedMode : 'video',
          status: item.status === 'completed' ? 'Completed' : 'Ongoing',
          available: directoryDoctor.available ?? true,
          availabilityLabel: directoryDoctor.availabilityLabel || 'Available now',
          nextAvailable: directoryDoctor.nextAvailable || 'Today, 06:00 PM',
          lastConcern: item.title || 'Follow-up consultation',
          isLastConsulted: index === 0,
        };
      });
  }, [consultations]);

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

    return {
      patientId: user?.id || '',
      doctorId: selectedDoctor.id,
      mode: consultationMode,
      type: consultationType,
      date: consultationType === 'scheduled' ? selectedDate : '',
      time: consultationType === 'scheduled' ? selectedTime : '',
      accessStatus: 'free',
      consultationFee: 0,
      platformCharge: 0,
      generateInvoice: false,
    };
  }, [consultationMode, consultationType, selectedDate, selectedDoctor, selectedTime, user?.id]);

  useEffect(() => {
    refreshFromStorage();
  }, [refreshFromStorage]);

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
  };

  const handleContinueDoctor = (doctorId) => {
    const doctor = previousDoctors.find((item) => item.id === String(doctorId));
    if (!doctor) return;

    setSelectedDoctorId(doctor.id);
    setShowContinuePanel(true);
    resetInlineFlow(doctor);
  };
  useEffect(() => {
    const followDoctorId = location.state?.followDoctorId;
    if (!followDoctorId) return;
    const doctor = previousDoctors.find((item) => item.id === String(followDoctorId));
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

  const handleUnlockConsultation = () => {
    if (!selectedDoctor || !draftPayload || !canContinue) return;

    setAccessStatus('ready');
    setPreparedPayload(draftPayload);
    setActiveAction(consultationMode);
    window.localStorage.setItem('patient_continue_consultation_payload', JSON.stringify(draftPayload));
  };

  const createConsultationSession = (mode) => {
    if (!selectedDoctor) return null;

    const consultationId = `continue-${selectedDoctor.id}-${mode}-${Date.now()}`;

    syncConsultation({
      id: consultationId,
      type: mode,
      doctorId: selectedDoctor.id,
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
      doctorId: selectedDoctor.id,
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

  const handleSendDoctorMessage = (text) => {
    if (!selectedDoctor || !text.trim()) return;

    const timestamp = new Date().toISOString();
    const existingThread = getStoredThreads().find(
      (thread) => String(thread.doctorId) === String(selectedDoctor.id)
    );

    const updatedThread = existingThread
      ? appendThreadMessage(existingThread.id, text)
      : createMessageThread({
          doctor: {
            id: Number(selectedDoctor.id),
            name: selectedDoctor.name,
            specialty: selectedDoctor.specialty,
          },
          concernCategory: selectedDoctor.lastConcern || 'Follow-up consultation',
          subject: `Follow-up with ${selectedDoctor.name}`,
          message: text,
        });

    if (updatedThread) {
      syncConsultation(buildMessageConsultation(updatedThread));
    }

    setMessageEntries((prev) => [
      ...prev,
      {
        id: `message-patient-${Date.now()}`,
        sender: 'patient',
        text,
        timestamp,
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
       <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Consultation Modes</h2>
            
          </div>
          <button
            type="button"
            onClick={() => navigate('/consultation/selection')}
            className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-base font-semibold text-slate-700 transition-colors hover:border-teal-200 hover:text-teal-700"
          >
            Explore all
          </button>
        </div>

        <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((action) => {
            const meta = getConsultationMeta(action.type);

            return (
              <button
                key={action.id}
                type="button"
                onClick={() => navigate(action.path)}
                className="rounded-[24px] border border-slate-200 bg-white p-4 sm:p-5 text-left transition-all hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
              >
                <div className={`inline-flex rounded-full px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold ${meta.softTone}`}>
                  {action.badge}
                </div>
                <h3 className="mt-3 sm:mt-4 text-base sm:text-xl font-bold text-slate-900">{action.label}</h3>
                <p className="mt-2 sm:mt-3 text-sm sm:text-base leading-relaxed sm:leading-7 text-slate-600 line-clamp-2 sm:line-clamp-none">{action.description}</p>
                <div className="mt-3 sm:mt-5 flex items-center justify-between text-sm sm:text-base">
                  <span className="font-semibold text-slate-900">{action.price}</span>
                  <span className="text-slate-500">{meta.eta}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900">Continue With Same Doctor</h2>
          <p className="mt-2 text-sm text-slate-600">
            Follow-up with your previous doctor directly without selecting doctor again.
          </p>
        </div>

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
                        <button
                          type="button"
                          onClick={() => handleContinueDoctor(doctor.id)}
                          className="rounded-md bg-teal-600 px-3 py-1 text-xs font-medium text-white hover:bg-teal-700"
                        >
                          Continue
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedDoctorView && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-2xl rounded-md bg-white p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">Doctor Follow-Up Details</h3>
                <button
                  type="button"
                  onClick={() => setSelectedDoctorViewId(null)}
                  className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  Close
                </button>
              </div>
              <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
                <table className="min-w-full text-sm">
                  <tbody>
                    <tr className="border-t border-slate-200">
                      <td className="px-3 py-2 font-semibold text-slate-700">Doctor</td>
                      <td className="px-3 py-2 text-slate-700">{selectedDoctorView.name}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="px-3 py-2 font-semibold text-slate-700">Specialty</td>
                      <td className="px-3 py-2 text-slate-700">{selectedDoctorView.specialty}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="px-3 py-2 font-semibold text-slate-700">Last Consultation</td>
                      <td className="px-3 py-2 text-slate-700">{selectedDoctorView.lastConsultationDate}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="px-3 py-2 font-semibold text-slate-700">Last Mode</td>
                      <td className="px-3 py-2 text-slate-700">{selectedDoctorView.lastConsultationMode}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="px-3 py-2 font-semibold text-slate-700">Status</td>
                      <td className="px-3 py-2 text-slate-700">{selectedDoctorView.status}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="px-3 py-2 font-semibold text-slate-700">Availability</td>
                      <td className="px-3 py-2 text-slate-700">
                        {selectedDoctorView.available ? selectedDoctorView.availabilityLabel : selectedDoctorView.nextAvailable}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDoctorViewId(null);
                    handleContinueDoctor(selectedDoctorView.id);
                  }}
                  className="rounded-md bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Continue With Same Doctor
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
          preparedPayload={preparedPayload}
          canContinue={canContinue}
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
      </section>

      <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Patient Dashboard</h1>
          <p className="text-xs sm:text-sm text-slate-500">Welcome back! Here's your health overview.</p>
        </div>
      </div>

        {recentActivity.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            No completed consultations yet.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-md border border-slate-200">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">Title</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">Doctor</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">Mode</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">Date</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">Status</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedActivity.map((item) => (
                    <tr key={item.id} className="border-t border-slate-200">
                      <td className="px-3 py-2 text-slate-800">{item.title}</td>
                      <td className="px-3 py-2 text-slate-700">{item.doctorName}</td>
                      <td className="px-3 py-2 text-slate-700">{formatConsultationType(item.type)}</td>
                      <td className="px-3 py-2 text-slate-700">{formatDisplayDate(item.completedAt || item.createdAt)}</td>
                      <td className="px-3 py-2 capitalize text-slate-700">{item.status}</td>
                      <td className="px-3 py-2">
                        <div className="mt-3 sm:mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedActivityId(item.id)}
                            className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            View
                          </button>
                          <ConsultationRatingAction
                            consultationId={item.id}
                            buttonClassName="inline-flex items-center rounded-md bg-teal-600 px-3 py-1 text-xs font-medium text-white hover:bg-teal-700"
                            alreadyRatedClassName="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4">
              <SimplePagination
                currentPage={activityPage}
                totalItems={recentActivity.length}
                pageSize={ACTIVITY_PAGE_SIZE}
                onPageChange={setActivityPage}
              />
            </div>
          </>
        )}

        {selectedActivity && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md bg-white p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Activity Details</h2>
                <button
                  type="button"
                  onClick={() => setSelectedActivityId(null)}
                  className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  Close
                </button>
              </div>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <DetailRow label="Title" value={selectedActivity.title} />
                <DetailRow label="Doctor" value={selectedActivity.doctorName} />
                <DetailRow label="Specialty" value={selectedActivity.specialty} />
                <DetailRow label="Mode" value={formatConsultationType(selectedActivity.type)} />
                <DetailRow label="Status" value={selectedActivity.status} />
                <DetailRow label="Started At" value={formatDisplayDate(selectedActivity.createdAt)} />
                <DetailRow label="Completed At" value={formatDisplayDate(selectedActivity.completedAt)} />
                <DetailRow label="Consultation ID" value={selectedActivity.id} />
              </div>
              <div className="mt-4">
                <ConsultationRatingAction
                  consultationId={selectedActivity.id}
                  buttonClassName="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
                  alreadyRatedClassName="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700"
                />
              </div>
            </div>
          </div>
        )}
      </section>
   
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="rounded-md border border-slate-200 p-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm text-slate-800">{value || '-'}</p>
    </div>
  );
}
