import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Calendar } from 'lucide-react';
import Pagination, { usePagination } from '../../components/doctor/Pagination';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import { doctorApi } from '../../apis/backendEndpoints';

const STATUS_INFO = {
  active:          { label: 'Active',          cls: 'bg-emerald-100 text-emerald-700' },
  follow_up_due:   { label: 'Follow-up Due',   cls: 'bg-orange-100 text-orange-700' },
  overdue:         { label: 'Overdue',         cls: 'bg-red-100 text-red-600' },
};

const TAB_FILTERS = ['All', 'Active', 'Follow-up Due', 'Overdue'];

export default function DoctorPatients() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('All');
  const [patients, setPatients] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notification, setNotification] = useState('');
  const [historyModal, setHistoryModal] = useState(null);
  const [followUpModal, setFollowUpModal] = useState(null);
  const [followUpData, setFollowUpData] = useState({ date: '', time: '', notes: '' });

  const loadPatients = () => {
    setLoading(true);
    setError('');
    doctorApi.getPatients({ tab, page: 1, page_size: 100 })
      .then((data) => {
        setPatients(Array.isArray(data?.patients) ? data.patients : []);
        setStats(data?.stats || {});
      })
      .catch((err) => {
        setPatients([]);
        setStats({});
        setError(err.message || 'Unable to load patients.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPatients();
  }, [tab]);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(''), 3000);
    return () => clearTimeout(timer);
  }, [notification]);

  const filtered = patients;
  const patientsPagination = usePagination(filtered, 10);

  const overdueCount = stats.overdue ?? patients.filter(p => p.status === 'overdue').length;
  const followUpCount = stats.followUpDue ?? patients.filter(p => p.status === 'follow_up_due').length;
  const totalCount = stats.all ?? stats.total ?? patients.length;

  const openHistory = async (patient) => {
    setHistoryModal(patient);
    try {
      const data = await doctorApi.getPatientById(patient.id || patient.patientId);
      setHistoryModal(data);
    } catch {
      setHistoryModal(patient);
    }
  };

  const handleBookFollowUp = async () => {
    if (followUpData.date && followUpData.time && followUpModal) {
      try {
        const patientLabel = followUpModal.alias || followUpModal.patientName || followUpModal.patientId || 'patient';
        await doctorApi.bookPatientFollowUp(followUpModal.id || followUpModal.patientId, followUpData);
        setNotification(`Follow-up scheduled for ${patientLabel} on ${followUpData.date} at ${followUpData.time}`);
        loadPatients();
      } catch (err) {
        setError(err.message || 'Unable to schedule follow-up.');
        return;
      }
      setFollowUpModal(null);
      setFollowUpData({ date: '', time: '', notes: '' });
    }
  };

  return (
    <div className="space-y-5">
      {notification && (
        <div className="fixed right-4 top-4 z-40 max-w-sm rounded-lg border border-emerald-200 bg-emerald-100 px-4 py-3 text-sm font-medium text-emerald-700">
          {notification}
        </div>
      )}

      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-800">My Patients</h1>
        <p className="text-slate-500 text-sm sm:text-base">
          {overdueCount > 0 && <span className="text-red-600 font-semibold">{overdueCount} overdue </span>}
          {followUpCount > 0 && <span className="text-orange-600 font-semibold">· {followUpCount} follow-up due </span>}
          · {loading ? 'Loading' : totalCount} total patients
        </p>
      </div>

      {/* Tab filters */}
      <div className="flex flex-wrap gap-2">
        {TAB_FILTERS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${tab === t ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}>
            {t}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <p className="text-sm sm:text-base font-medium">Loading patients...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <p className="text-xl sm:text-2xl mb-2">👤</p>
            <p className="text-sm sm:text-base font-medium">No patients in this category</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Patient', 'Last Consultation', 'Concern', 'Follow-up Due', 'Total Visits', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patientsPagination.paginatedItems.map(p => {
                  const s = STATUS_INFO[p.status] || STATUS_INFO.active;
                  const lastConsult = p.lastConsult || {};
                  const alias = p.alias || p.patientName || p.patientId || 'Patient';
                  return (
                    <tr key={p.id} className={`hover:bg-slate-50/60 transition-colors ${p.status === 'overdue' ? 'bg-red-50/20' : p.status === 'follow_up_due' ? 'bg-orange-50/20' : ''}`}>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-emerald-700">{alias.slice(-2)}</span>
                          </div>
                          <span className="text-base font-semibold text-slate-800">{alias}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-sm px-1.5 py-0.5 rounded-full font-medium ${TYPE_COLORS[lastConsult.type] || 'bg-slate-100 text-slate-700'}`}>{lastConsult.type || 'Consultation'}</span>
                          <span className="text-sm text-slate-500 whitespace-nowrap">{lastConsult.date || '-'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600">{lastConsult.concern || '-'}</td>
                      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                        {p.followUpDue
                          ? <span className={p.status === 'overdue' ? 'font-semibold text-red-600' : 'font-medium text-orange-600'}>{p.followUpDue}</span>
                          : <span className="text-slate-400">-</span>
                        }
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600 text-center">{p.totalConsults}</td>
                      <td className="px-4 py-3.5">
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex gap-1.5">
                          <button onClick={() => openHistory(p)} className="text-sm text-blue-600 hover:underline font-medium whitespace-nowrap">History</button>
                          <span className="text-slate-200">|</span>
                          <button onClick={() => navigate('/doctor/messages', { state: { patientId: p.id || p.patientId, patientAlias: alias } })} className="text-sm text-emerald-600 hover:underline font-medium">Message</button>
                          {p.followUpDue && (
                            <>
                              <span className="text-slate-200">|</span>
                              <button onClick={() => { setFollowUpModal(p); setFollowUpData({ date: '', time: '', notes: '' }); }} className="text-sm text-orange-600 hover:underline font-medium whitespace-nowrap">Book Follow-up</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination {...patientsPagination} onPageChange={patientsPagination.setPage} />
      </div>

      {/* History Modal */}
      {historyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-96 overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-800">Consultation History - {historyModal.alias || historyModal.patientName || 'Patient'}</h2>
              <button onClick={() => setHistoryModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {historyModal.history && historyModal.history.length > 0 ? (
              <div className="space-y-3">
                {historyModal.history.map((h, i) => (
                  <div key={i} className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${TYPE_COLORS[h.type]}`}>{h.type}</span>
                        <span className="text-sm font-semibold text-slate-800">{h.date}</span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 mb-2"><strong>Concern:</strong> {h.concern}</p>
                    <p className="text-sm text-slate-600 mb-2"><strong>Prescription:</strong> {h.prescription}</p>
                    <p className="text-sm text-slate-500"><strong>Notes:</strong> {h.notes}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-center py-8">No consultation history available</p>
            )}

            <div className="flex gap-3 mt-4 pt-4 border-t border-slate-200">
              <button onClick={() => setHistoryModal(null)} className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-lg font-medium hover:bg-slate-50 transition">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Follow-up Booking Modal */}
      {followUpModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-800">Book Follow-up</h2>
              <button onClick={() => setFollowUpModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Patient: {followUpModal.alias || followUpModal.patientName || 'Patient'}</label>
                <p className="text-sm text-slate-500">Follow-up Due: {followUpModal.followUpDue}</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Select Date</label>
                <input
                  type="date"
                  value={followUpData.date}
                  onChange={(e) => setFollowUpData(p => ({ ...p, date: e.target.value }))}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Select Time</label>
                <input
                  type="time"
                  value={followUpData.time}
                  onChange={(e) => setFollowUpData(p => ({ ...p, time: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Notes (Optional)</label>
                <textarea
                  value={followUpData.notes}
                  onChange={(e) => setFollowUpData(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Add follow-up notes..."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  rows="3"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setFollowUpModal(null)} className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-lg font-medium hover:bg-slate-50 transition">
                Cancel
              </button>
              <button
                onClick={handleBookFollowUp}
                disabled={!followUpData.date || !followUpData.time}
                className="flex-1 flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 text-white py-2 rounded-lg font-medium transition"
              >
                <Calendar className="w-4 h-4" />
                Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
