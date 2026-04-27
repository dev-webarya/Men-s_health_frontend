import React, { useState, useEffect } from 'react';
import { TYPE_COLORS, CONCERN_CATEGORIES } from '../../utils/constants/consultation';

const ALL_REQUESTS = [
  { id: 1, type: 'Chat',    patient: 'User4729', concern: 'Erectile Dysfunction',    detail: 'Experiencing reduced performance and libido for past 3 months. Age 32.',            time: '2 min ago',  urgent: true,  fee: 399, status: 'created' },
  { id: 2, type: 'Message', patient: 'User1234', concern: 'Hair Loss',                detail: 'Significant hair thinning at the crown area. Started 6 months ago.',              time: '15 min ago', urgent: false, fee: 299, status: 'created' },
  { id: 3, type: 'Audio',   patient: 'User8822', concern: 'Testosterone & Energy',   detail: 'Fatigue and low energy levels. Suspected low testosterone levels.',               time: '1 hr ago',   urgent: false, fee: 499, status: 'created' },
  { id: 4, type: 'Video',   patient: 'User5501', concern: 'Prostate Concerns',        detail: 'Frequent urination at night and on waking up. Started 2 months ago.',            time: '2 hrs ago',  urgent: true,  fee: 699, status: 'awaiting_payment' },
  { id: 5, type: 'Message', patient: 'User9932', concern: 'STI Concerns',             detail: 'Looking for anonymous consultation regarding STI screening options.',             time: '3 hrs ago',  urgent: false, fee: 299, status: 'created' },
  { id: 6, type: 'Video',   patient: 'User3311', concern: 'Premature Ejaculation',   detail: 'Seeking video consultation for premature ejaculation treatment options.',      time: '4 hrs ago',  urgent: false, fee: 699, status: 'provider_assigned' },
];

const STATUS_INFO = {
  created:           { label: 'New',              cls: 'bg-teal-100 text-teal-700' },
  awaiting_payment:  { label: 'Awaiting Payment', cls: 'bg-yellow-100 text-yellow-700' },
  provider_assigned: { label: 'Assigned',         cls: 'bg-blue-100 text-blue-700' },
};

const TYPE_FILTERS = ['All', 'Video', 'Audio', 'Chat', 'Message'];

export default function DoctorRequests() {
  const [typeFilter, setTypeFilter] = useState('All');
  const [requests, setRequests]     = useState(ALL_REQUESTS);
  const [accepted, setAccepted]     = useState([]);
  const [declined, setDeclined]     = useState([]);
  const [notification, setNotification] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);


  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const filtered = requests
    .filter(r => !declined.includes(r.id))
    .filter(r => typeFilter === 'All' || r.type === typeFilter);

  const pendingCount = requests.filter(r => !accepted.includes(r.id) && !declined.includes(r.id)).length;

  const handleAccept = (request) => {
    setConfirmModal({
      type: 'accept',
      request,
      title: `Accept ${request.concern} consultation?`,
      message: `Patient: ${request.patient} | Fee: ₹${request.fee}`
    });
  };

  const handleDecline = (request) => {
    setConfirmModal({
      type: 'decline',
      request,
      title: 'Decline this consultation request?',
      message: 'The patient will be notified and offered an alternative doctor.'
    });
  };

  const confirmAction = async () => {
    if (!confirmModal) return;
    
    await new Promise(resolve => setTimeout(resolve, 800));
    
    if (confirmModal.type === 'accept') {
      setAccepted(p => [...p, confirmModal.request.id]);
      setNotification({
        type: 'success',
        msg: `✓ Consultation with ${confirmModal.request.patient} accepted! Check Active/Scheduled.`
      });
    } else if (confirmModal.type === 'decline') {
      setDeclined(p => [...p, confirmModal.request.id]);
      setNotification({
        type: 'info',
        msg: `Request from ${confirmModal.request.patient} declined.`
      });
    }
    
    setConfirmModal(null);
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
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                confirmModal.type === 'accept' ? 'bg-emerald-100' : 'bg-orange-100'
              }`}>
                <span className="text-xl">{confirmModal.type === 'accept' ? '✓' : '⚠'}</span>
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
                className={`flex-1 px-4 py-2 rounded-lg text-white font-medium transition-colors ${
                  confirmModal.type === 'accept' 
                    ? 'bg-emerald-600 hover:bg-emerald-700' 
                    : 'bg-orange-600 hover:bg-orange-700'
                }`}>
                {confirmModal.type === 'accept' ? 'Accept' : 'Decline'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800">Instant Queue</h1>
          <p className="text-slate-500 text-sm sm:text-base">{pendingCount} pending consultation request{pendingCount !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Type filters */}
      <div className="flex flex-wrap gap-2">
        {TYPE_FILTERS.map(f => (
          <button key={f} onClick={() => setTypeFilter(f)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${typeFilter === f ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}>
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-slate-400">
            <div className="text-3xl mb-3">🎉</div>
            <p className="font-medium text-base">All caught up!</p>
            <p className="text-sm mt-0.5">No pending requests right now.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Type', 'Patient', 'Concern', 'Detail', 'Received', 'Fee', 'Status', 'Action'].map(h => (
                    <th key={h} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(r => {
                  const s = STATUS_INFO[r.status] || { label: r.status, cls: 'bg-slate-100 text-slate-600' };
                  const isAccepted = accepted.includes(r.id);
                  return (
                    <tr key={r.id} className={`hover:bg-slate-50/60 transition-colors ${r.urgent ? 'bg-red-50/30' : ''}`}>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[r.type]}`}>{r.type}</span>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-emerald-700">{r.patient.slice(-2)}</span>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{r.patient}</p>
                            {r.urgent && <span className="text-sm text-red-600 font-semibold">Urgent</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-700 font-medium max-w-32">
                        <span className="leading-snug">{r.concern}</span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-500 max-w-48">
                        <span className="leading-snug line-clamp-2">{r.detail}</span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-400 whitespace-nowrap">{r.time}</td>
                      <td className="px-4 py-3.5 text-base font-semibold text-slate-800 whitespace-nowrap">₹{r.fee}</td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                        {isAccepted ? (
                          <span className="text-sm text-emerald-600 font-semibold">✓ Accepted</span>
                        ) : (
                          <div className="flex gap-1.5">
                            <button 
                              onClick={() => handleAccept(r)}
                              className="text-sm bg-emerald-500 hover:bg-emerald-600 text-white px-2.5 py-1.5 rounded-md font-medium transition-colors">
                              Accept
                            </button>
                            <button 
                              onClick={() => handleDecline(r)}
                              className="text-sm bg-red-50 hover:bg-red-100 text-red-600 px-2 py-1.5 rounded-md font-medium transition-colors">
                              Decline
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

      {accepted.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 text-sm text-emerald-700 font-medium">
          ✓ {accepted.length} request(s) accepted — navigate to <strong>Active / Scheduled</strong> to begin those consultations.
        </div>
      )}
    </div>
  );
}



