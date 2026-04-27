import React, { useState, useEffect } from 'react';
import { TYPE_COLORS } from '../../utils/constants/consultation';

const COMPLETED_DATA = [
  { id: 1, type: 'Video',   patient: 'User3312', concern: 'Erectile Dysfunction',  date: 'Apr 6, 2026', duration: '28 min', earning: 560, status: 'completed',  prescriptionIssued: true,  notes: '' },
  { id: 2, type: 'Chat',    patient: 'User7891', concern: 'Low Testosterone',       date: 'Apr 6, 2026', duration: '35 min', earning: 319, status: 'completed',  prescriptionIssued: false, notes: '' },
  { id: 3, type: 'Audio',   patient: 'User5566', concern: 'Performance Anxiety',   date: 'Apr 5, 2026', duration: '30 min', earning: 399, status: 'completed',  prescriptionIssued: true,  notes: '' },
  { id: 4, type: 'Message', patient: 'User1123', concern: 'Hair Loss',              date: 'Apr 4, 2026', duration: '-',       earning: 239, status: 'completed',  prescriptionIssued: false, notes: '' },
  { id: 5, type: 'Audio',   patient: 'User9900', concern: 'Prostate Check (BPH)',  date: 'Apr 3, 2026', duration: '45 min', earning: 479, status: 'completed',  prescriptionIssued: true,  notes: '' },
  { id: 6, type: 'Video',   patient: 'User4411', concern: 'Premature Ejaculation', date: 'Apr 2, 2026', duration: '20 min', earning: 0,   status: 'cancelled',  prescriptionIssued: false, notes: '' },
  { id: 7, type: 'Audio',   patient: 'User6612', concern: 'STI Concerns',          date: 'Apr 1, 2026', duration: '-',       earning: 0,   status: 'no_show',    prescriptionIssued: false, notes: '' },
];

const STATUS_INFO = {
  completed: { label: 'Completed', cls: 'bg-emerald-100 text-emerald-700' },
  cancelled:  { label: 'Cancelled',  cls: 'bg-red-100 text-red-500' },
  no_show:    { label: 'No Show',    cls: 'bg-slate-100 text-slate-500' },
};

const TAB_FILTERS = ['All', 'Completed', 'Cancelled', 'No Show'];

export default function DoctorCompleted() {
  const [tab, setTab]                      = useState('All');
  const [completed, setCompleted]          = useState(COMPLETED_DATA);
  const [notesOpen, setNotesOpen]          = useState({});
  const [notesText, setNotesText]          = useState(Object.fromEntries(COMPLETED_DATA.map(c => [c.id, c.notes])));
  const [savedNotes, setSavedNotes]        = useState({});
  const [notification, setNotification]    = useState(null);
  const [confirmModal, setConfirmModal]    = useState(null);
  const [loading, setLoading]              = useState(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const filtered = completed.filter(c => {
    if (tab === 'All')       return true;
    if (tab === 'Completed') return c.status === 'completed';
    if (tab === 'Cancelled') return c.status === 'cancelled';
    if (tab === 'No Show')   return c.status === 'no_show';
    return true;
  });

  const totalEarnings = completed.filter(c => c.status === 'completed').reduce((s, c) => s + c.earning, 0);

  const handleIssuePrescriptionClick = (consultation) => {
    setConfirmModal({
      type: 'prescription',
      consultation,
      title: 'Issue Prescription',
      message: `Issue prescription for ${consultation.patient}?`
    });
  };

  const handleSendFollowupReminderClick = (consultation) => {
    setConfirmModal({
      type: 'reminder',
      consultation,
      title: 'Send Follow-up Reminder',
      message: `Send follow-up reminder to ${consultation.patient}?`
    });
  };

  const confirmAction = async () => {
    if (!confirmModal) return;
    setLoading(confirmModal.type);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const { type, consultation } = confirmModal;
    
    if (type === 'prescription') {
      setCompleted(prev =>
        prev.map(c => c.id === consultation.id
          ? { ...c, prescriptionIssued: true }
          : c
        )
      );
      setNotification({
        type: 'success',
        msg: `✓ Prescription issued for ${consultation.patient}!`
      });
    } else if (type === 'reminder') {
      setNotification({
        type: 'success',
        msg: `✓ Follow-up reminder sent to ${consultation.patient}!`
      });
    }
    
    setConfirmModal(null);
    setLoading(null);
  };

  const handleSaveNotes = (id) => {
    setSavedNotes(p => ({ ...p, [id]: notesText[id] }));
    setNotesOpen(p => ({ ...p, [id]: false }));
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
                <span className="text-xl">✓</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">{confirmModal.title}</h2>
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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800">Completed Consultations</h1>
          <p className="text-slate-500 text-sm sm:text-base">{completed.filter(c => c.status === 'completed').length} completed · Total earnings: <span className="font-semibold text-emerald-600">₹{totalEarnings.toLocaleString('en-IN')}</span></p>
        </div>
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
        <div className="overflow-x-auto">
          <table className="w-full text-base">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Type', 'Patient', 'Concern', 'Date', 'Duration', 'Earnings', 'Prescription', 'Status', 'Notes'].map(h => (
                  <th key={h} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const s = STATUS_INFO[c.status] || { label: c.status, cls: 'bg-slate-100 text-slate-600' };
                const isOpen = notesOpen[c.id];
                return (
                  <React.Fragment key={c.id}>
                    <tr className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[c.type]}`}>{c.type}</span>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-slate-600">{c.patient.slice(-2)}</span>
                          </div>
                          <span className="text-base font-medium text-slate-800">{c.patient}</span>
                        </div>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-600">{c.concern}</td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-500 whitespace-nowrap">{c.date}</td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-500 whitespace-nowrap">{c.duration}</td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-sm sm:text-base font-semibold whitespace-nowrap">
                        {c.earning > 0 ? <span className="text-emerald-600">₹{c.earning}</span> : <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        {c.status === 'completed' ? (
                          c.prescriptionIssued
                            ? <span className="text-sm text-emerald-600 font-semibold whitespace-nowrap">Issued ✓</span>
                            : <button 
                                onClick={() => handleIssuePrescriptionClick(c)}
                                className="text-sm text-blue-600 hover:text-blue-800 hover:underline font-medium whitespace-nowrap transition-colors">
                                Issue Now
                              </button>
                        ) : <span className="text-sm text-slate-400">—</span>}
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        {c.status === 'completed' && (
                          <div className="flex gap-1.5 flex-wrap">
                            <button
                              onClick={() => setNotesOpen(p => ({ ...p, [c.id]: !p[c.id] }))}
                              className="text-sm text-slate-600 hover:text-slate-800 border border-slate-200 hover:border-slate-300 px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap"
                            >
                              {isOpen ? 'Close' : savedNotes[c.id] ? 'Edit Notes' : 'Add Notes'}
                            </button>
                            <button
                              onClick={() => handleSendFollowupReminderClick(c)}
                              className="text-sm text-purple-600 hover:text-purple-700 border border-purple-200 hover:border-purple-300 px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap"
                            >
                              Reminder
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="border-b border-slate-100 bg-slate-50">
                        <td colSpan="9" className="px-4 py-3.5">
                          <div className="space-y-2">
                            <p className="text-sm font-semibold text-slate-600">Consultation Notes</p>
                            <textarea
                              value={notesText[c.id]}
                              onChange={e => setNotesText(p => ({ ...p, [c.id]: e.target.value }))}
                              placeholder="Add detailed notes about this consultation..."
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
                              rows="3"
                            />
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => setNotesOpen(p => ({ ...p, [c.id]: false }))}
                                className="text-sm text-slate-600 px-3 py-1.5 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handleSaveNotes(c.id)}
                                className="text-sm text-white px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors"
                              >
                                Save Notes
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
