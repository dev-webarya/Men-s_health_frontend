import React, { useEffect, useMemo, useState } from 'react';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import { getLatestAppointment } from '../../utils/latestAppointment';

const CALLS_DATA = [
  { id: 1, type: 'Video', patient: 'User4729', concern: 'Premature Ejaculation', status: 'in_waiting_room', scheduledAt: '3:00 PM', fee: 699 },
  { id: 2, type: 'Audio', patient: 'User8822', concern: 'Testosterone & Energy', status: 'scheduled', scheduledAt: '4:00 PM', fee: 499 },
  { id: 3, type: 'Video', patient: 'User5501', concern: 'Erectile Dysfunction', status: 'scheduled', scheduledAt: '5:30 PM', fee: 699 },
  { id: 4, type: 'Audio', patient: 'User3309', concern: 'Performance Anxiety', status: 'scheduled', scheduledAt: '6:00 PM', fee: 499 },
];

const STATUS_INFO = {
  in_waiting_room: { label: 'In Waiting Room', cls: 'bg-orange-100 text-orange-700', dot: 'bg-orange-400 animate-pulse' },
  scheduled: { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700', dot: 'bg-blue-300' },
  active: { label: 'In Progress', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-400 animate-pulse' },
};

const TAB_FILTERS = ['All', 'Video', 'Audio'];

const safeText = (value) => {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'string' && value.trim() === '') return '-';
  return value;
};

const toReadableSize = (size = 0) => {
  if (!size) return '-';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
};

export default function DoctorCalls() {
  const [tab, setTab] = useState('All');
  const [calls, setCalls] = useState(CALLS_DATA);
  const [notification, setNotification] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [loading, setLoading] = useState(null);
  const [latestAppointment, setLatestAppointment] = useState(() => getLatestAppointment());
  const [reviewed, setReviewed] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState('');

  useEffect(() => {
    const refresh = () => setLatestAppointment(getLatestAppointment());
    window.addEventListener('storage', refresh);
    refresh();
    return () => window.removeEventListener('storage', refresh);
  }, []);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [notification]);

  const filtered = calls.filter((call) => tab === 'All' || call.type === tab);
  const waitingCount = calls.filter((call) => call.status === 'in_waiting_room').length;

  const displayPatientName = useMemo(() => {
    if (!latestAppointment?.patient) return '-';
    if (latestAppointment.patient.isAlias) {
      return safeText(latestAppointment.patient.alias);
    }
    return safeText(latestAppointment.patient.name);
  }, [latestAppointment]);

  const handleAnswerNowClick = (call) => {
    setConfirmModal({
      type: 'answer',
      call,
      title: 'Answer Call',
      message: `${call.type} call from ${call.patient} regarding ${call.concern}`,
    });
  };

  const confirmAction = async () => {
    if (!confirmModal) return;
    setLoading(confirmModal.type);

    await new Promise((resolve) => setTimeout(resolve, 1200));

    const { type, call } = confirmModal;
    if (type === 'answer') {
      setCalls((prev) => prev.map((item) => (item.id === call.id ? { ...item, status: 'active' } : item)));
      setNotification({
        type: 'success',
        msg: `Connected with ${call.patient}. Call active.`,
      });
    }

    setConfirmModal(null);
    setLoading(null);
  };

  const handleOpenFile = (file) => {
    if (!file?.dataUrl) return;
    window.open(file.dataUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadFile = (file) => {
    if (!file?.dataUrl) return;
    const link = document.createElement('a');
    link.href = file.dataUrl;
    link.download = file.name || 'attachment';
    link.click();
  };

  return (
    <div className="space-y-5">
      {notification && (
        <div className={`px-4 py-3 rounded-lg text-sm font-medium fixed top-4 right-4 z-40 max-w-sm ${notification.type === 'success'
          ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
          : 'bg-blue-100 text-blue-700 border border-blue-200'
          }`}
        >
          {notification.msg}
        </div>
      )}

      {confirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <span className="text-xl">Call</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">{confirmModal.title}</h2>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-slate-700">{confirmModal.message}</p>
              <p className="text-sm text-slate-600 mt-2 font-medium">Fee: Rs {confirmModal.call?.fee}</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction}
                disabled={loading === confirmModal.type}
                className="flex-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors disabled:opacity-50"
              >
                {loading === confirmModal.type ? 'Connecting...' : 'Answer Call'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-800">Audio & Video Calls</h1>
        <p className="text-slate-500 text-sm sm:text-base">
          {waitingCount > 0 && <span className="text-orange-600 font-semibold">{waitingCount} patient{waitingCount > 1 ? 's' : ''} in waiting room · </span>}
          {calls.filter((call) => call.status === 'scheduled').length} upcoming call{calls.filter((call) => call.status === 'scheduled').length !== 1 ? 's' : ''} today
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-2">
            {TAB_FILTERS.map((item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${tab === item ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-base">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    {['Type', 'Patient', 'Concern', 'Scheduled', 'Fee', 'Status', 'Action'].map((heading) => (
                      <th key={heading} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((call) => {
                    const status = STATUS_INFO[call.status];
                    return (
                      <tr key={call.id} className={`hover:bg-slate-50/60 transition-colors ${call.status === 'in_waiting_room' ? 'bg-orange-50/30' : ''}`}>
                        <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                          <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[call.type]}`}>{call.type}</span>
                        </td>
                        <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                              <span className="text-sm font-bold text-emerald-700">{call.patient.slice(-2)}</span>
                            </div>
                            <span className="text-base font-medium text-slate-800">{call.patient}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-slate-600">{call.concern}</td>
                        <td className="px-4 py-3.5 text-sm text-slate-500 whitespace-nowrap">{call.scheduledAt}</td>
                        <td className="px-4 py-3.5 text-base font-semibold text-slate-800 whitespace-nowrap">Rs {call.fee}</td>
                        <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                            <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${status.cls}`}>{status.label}</span>
                          </div>
                        </td>
                        <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                          {call.status === 'in_waiting_room' ? (
                            <button
                              onClick={() => handleAnswerNowClick(call)}
                              className="text-sm bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap"
                            >
                              Answer Now
                            </button>
                          ) : (
                            <span className="text-sm text-slate-400 font-medium whitespace-nowrap">Join at {call.scheduledAt}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-4 max-h-[78vh] overflow-y-auto space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-800">Appointment Details</h2>
              <p className="text-xs text-slate-500 mt-1">Synced from latest patient booking form.</p>
            </div>
            <button
              onClick={() => setLatestAppointment(getLatestAppointment())}
              className="text-xs text-emerald-700 border border-emerald-200 hover:bg-emerald-50 px-2.5 py-1 rounded-md"
            >
              Refresh
            </button>
          </div>

          <section className="border border-slate-200 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Patient Details</h3>
            <div className="space-y-1.5 text-sm">
              <p><span className="text-slate-500">Name:</span> <span className="text-slate-800 font-medium">{displayPatientName}</span></p>
              <p><span className="text-slate-500">Age:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.patient?.age)}</span></p>
              <p><span className="text-slate-500">DOB:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.patient?.dob)}</span></p>
              <p><span className="text-slate-500">Gender:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.patient?.gender)}</span></p>
              <p><span className="text-slate-500">Language:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.patient?.language)}</span></p>
            </div>
          </section>

          <section className="border border-slate-200 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Consultation Details</h3>
            <div className="space-y-1.5 text-sm">
              <p><span className="text-slate-500">Category:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.consultation?.category)}</span></p>
              <p><span className="text-slate-500">Title:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.consultation?.title)}</span></p>
              <p><span className="text-slate-500">Description:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.consultation?.description)}</span></p>
              <p><span className="text-slate-500">Duration:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.consultation?.duration)}</span></p>
              <p><span className="text-slate-500">Severity:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.consultation?.severity)}</span></p>
              <p><span className="text-slate-500">Medications:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.consultation?.medications)}</span></p>
              <p><span className="text-slate-500">Previous Diagnosis:</span> <span className="text-slate-800 font-medium">{safeText(latestAppointment?.consultation?.previousDiagnosis)}</span></p>
            </div>
          </section>

          <section className="border border-slate-200 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Uploaded Files</h3>
            {latestAppointment?.uploads?.length ? (
              <div className="space-y-3">
                {latestAppointment.uploads.map((file) => (
                  <div key={file.id} className="border border-slate-200 rounded-lg p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-slate-800 break-all">{safeText(file.name)}</p>
                        <p className="text-xs text-slate-500">{toReadableSize(file.size)}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleOpenFile(file)}
                          className="text-xs text-blue-700 border border-blue-200 hover:bg-blue-50 px-2 py-1 rounded"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleDownloadFile(file)}
                          className="text-xs text-emerald-700 border border-emerald-200 hover:bg-emerald-50 px-2 py-1 rounded"
                        >
                          Download
                        </button>
                      </div>
                    </div>
                    {file.isImage && file.dataUrl && (
                      <img src={file.dataUrl} alt={file.name} className="mt-2 rounded border border-slate-200 max-h-36 object-cover" />
                    )}
                    {file.isPdf && (
                      <p className="text-xs text-slate-500 mt-2">PDF file · opens in new tab</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No files uploaded</p>
            )}
          </section>

          <section className="border border-slate-200 rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-700">Doctor Review</h3>
              <button
                onClick={() => setReviewed((prev) => !prev)}
                className={`text-xs px-2.5 py-1 rounded ${reviewed ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}
              >
                {reviewed ? 'Reviewed' : 'Mark as Reviewed'}
              </button>
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Doctor Notes</label>
              <textarea
                value={doctorNotes}
                onChange={(event) => setDoctorNotes(event.target.value)}
                rows={4}
                placeholder="Add notes for this appointment..."
                className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
