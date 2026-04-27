import React, { useState, useEffect } from 'react';
import { TYPE_COLORS } from '../../utils/constants/consultation';

const ONGOING = [
  { id: 1, type: 'Chat',   patient: 'User4729', concern: 'Erectile Dysfunction',    scheduledAt: '10:45 AM', startedAt: '10:46 AM', status: 'active',          duration: '14 min' },
  { id: 2, type: 'Audio',  patient: 'User8822', concern: 'Testosterone & Energy',   scheduledAt: '10:55 AM', startedAt: '10:57 AM', status: 'active',          duration: '6 min'  },
  { id: 3, type: 'Video',  patient: 'User7881', concern: 'Prostate Concerns',       scheduledAt: '11:30 AM', startedAt: null,        status: 'in_waiting_room', duration: '-'      },
  { id: 4, type: 'Video',  patient: 'User5501', concern: 'Premature Ejaculation',   scheduledAt: '3:00 PM',  startedAt: null,        status: 'scheduled',       duration: '-'      },
  { id: 5, type: 'Chat',   patient: 'User3309', concern: 'Performance Anxiety',     scheduledAt: '4:30 PM',  startedAt: null,        status: 'scheduled',       duration: '-'      },
];

const STATUS_INFO = {
  active:          { label: 'In Progress',   cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-400 animate-pulse' },
  in_waiting_room: { label: 'Waiting Room',  cls: 'bg-teal-100 text-teal-700',      dot: 'bg-teal-400 animate-pulse' },
  scheduled:       { label: 'Scheduled',     cls: 'bg-indigo-100 text-indigo-700',  dot: 'bg-indigo-300' },
};

const TAB_FILTERS = ['All', 'In Progress', 'Waiting Room', 'Scheduled'];

export default function DoctorOngoing() {
  const [tab, setTab]             = useState('All');
  const [consultations, setConsultations] = useState(ONGOING);
  const [notification, setNotification]   = useState(null);
  const [confirmModal, setConfirmModal]   = useState(null);
  const [loading, setLoading]             = useState(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const filtered = consultations.filter(c => {
    if (tab === 'All') return true;
    if (tab === 'In Progress')  return c.status === 'active';
    if (tab === 'Waiting Room') return c.status === 'in_waiting_room';
    if (tab === 'Scheduled')    return c.status === 'scheduled';
    return true;
  });

  const activeCount   = consultations.filter(c => c.status === 'active').length;
  const waitingCount  = consultations.filter(c => c.status === 'in_waiting_room').length;
  const scheduledCount = consultations.filter(c => c.status === 'scheduled').length;

  const handleRejoinClick = (consultation) => {
    setConfirmModal({
      type: 'rejoin',
      consultation,
      title: `Rejoin consultation with ${consultation.patient}?`,
      message: `Type: ${consultation.type} | Concern: ${consultation.concern}`
    });
  };

  const handleEndConsultationClick = (consultation) => {
    setConfirmModal({
      type: 'end',
      consultation,
      title: 'End Consultation',
      message: `Mark consultation with ${consultation.patient} as complete? Duration: ${consultation.duration}`
    });
  };

  const handleRescheduleClick = (consultation) => {
    setConfirmModal({
      type: 'reschedule',
      consultation,
      title: 'Reschedule Consultation',
      message: `Reschedule consultation with ${consultation.patient}? Currently scheduled for ${consultation.scheduledAt}`
    });
  };

  const confirmAction = async () => {
    if (!confirmModal) return;
    setLoading(confirmModal.type);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const { type, consultation } = confirmModal;
    
    if (type === 'rejoin') {
      setNotification({
        type: 'success',
        msg: `✓ Joined consultation with ${consultation.patient}`
      });
    } else if (type === 'end') {
      setConsultations(prev =>
        prev.map(c => c.id === consultation.id
          ? { ...c, status: 'completed' }
          : c
        )
      );
      setNotification({
        type: 'success',
        msg: `✓ Consultation with ${consultation.patient} marked as complete`
      });
    } else if (type === 'reschedule') {
      setNotification({
        type: 'success',
        msg: `✓ Reschedule request sent for ${consultation.patient}`
      });
    }
    
    setConfirmModal(null);
    setLoading(null);
  };

  return (
    <div className="space-y-5">
      {notification && (
        <div className={`px-4 py-3 rounded-lg text-sm font-medium fixed top-4 right-4 z-40 max-w-sm ${
          notification.type === 'success' 
            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' 
            : 'bg-blue-100 text-blue-700 border border-blue-200'
        }`}>
          {notification.msg}
        </div>
      )}

      {confirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-xl">📞</span>
              </div>
              <h2 className="text-lg font-bold text-slate-800">{confirmModal.title}</h2>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-slate-700">{confirmModal.message}</p>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setConfirmModal(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors">
                Cancel
              </button>
              <button 
                onClick={confirmAction}
                disabled={loading === confirmModal.type}
                className="flex-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors disabled:opacity-50">
                {loading === confirmModal.type ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-800">Active / Scheduled</h1>
        <p className="text-slate-500 text-sm sm:text-base">
          <span className="text-emerald-600 font-semibold">{activeCount} in progress</span>
          {waitingCount > 0 && <> · <span className="text-teal-600 font-semibold">{waitingCount} in waiting room</span></>}
          {scheduledCount > 0 && <> · {scheduledCount} scheduled today</>}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TAB_FILTERS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${tab === t ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <p className="text-2xl mb-2">📋</p>
            <p className="font-medium text-base">No consultations in this category.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Type', 'Patient', 'Concern', 'Scheduled', 'Status', 'Duration', 'Action'].map(h => (
                    <th key={h} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(c => {
                  const s = STATUS_INFO[c.status];
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[c.type]}`}>{c.type}</span>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-emerald-700">{c.patient.slice(-2)}</span>
                          </div>
                          <span className="text-base font-medium text-slate-800">{c.patient}</span>
                        </div>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-600">{c.concern}</td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-500 whitespace-nowrap">{c.scheduledAt}</td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                          <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                        </div>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-500 whitespace-nowrap">{c.duration}</td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        {c.status === 'active' ? (
                          <div className="flex gap-1.5 flex-wrap">
                            <button
                              onClick={() => handleEndConsultationClick(c)}
                              className="text-sm text-red-600 hover:text-red-700 border border-red-200 hover:border-red-300 px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap"
                            >
                              End
                            </button>
                          </div>
                        ) : c.status === 'in_waiting_room' ? (
                          <div className="flex gap-1.5 flex-wrap">
                            <button
                              onClick={() => handleRejoinClick(c)}
                              className="text-sm text-emerald-600 hover:text-emerald-700 border border-emerald-200 hover:border-emerald-300 px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap"
                            >
                              Rejoin
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-1.5 flex-wrap">
                            <button
                              onClick={() => handleRescheduleClick(c)}
                              className="text-sm text-blue-600 hover:text-blue-700 border border-blue-200 hover:border-blue-300 px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap"
                            >
                              Reschedule
                            </button>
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
      </div>
    </div>
  );
}
