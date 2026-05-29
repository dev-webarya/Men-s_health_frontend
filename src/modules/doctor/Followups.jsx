import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Clock, CheckCircle, AlertCircle, MessageSquare } from 'lucide-react';
import Pagination, { usePagination } from '../../components/doctor/Pagination';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import { doctorApi } from '../../apis/backendEndpoints';
import { getResponseList } from '../../utils/doctorPanelData';

const STATUS_INFO = {
  scheduled: { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700', icon: Calendar },
  due_soon: { label: 'Due Soon', cls: 'bg-orange-100 text-orange-700', icon: Clock },
  overdue: { label: 'Overdue', cls: 'bg-red-100 text-red-700', icon: AlertCircle },
  completed: { label: 'Completed', cls: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
};

const TAB_FILTERS = ['All', 'Scheduled', 'Due Soon', 'Overdue'];

export default function DoctorFollowups() {
  const [tab, setTab] = useState('All');
  const [followups, setFollowups] = useState([]);
  const [stats, setStats] = useState({ total: 0, overdue: 0, dueSoon: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showSetModal, setShowSetModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [newFollowUp, setNewFollowUp] = useState({ date: '', notes: '', mode: 'Video' });

  const loadFollowups = useCallback(({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    doctorApi.getFollowUps({ tab })
      .then((data) => {
        setFollowups(getResponseList(data, ['followUps', 'followups', 'follow_ups', 'items', 'data']));
        setStats(data.stats || { total: 0, overdue: 0, dueSoon: 0 });
      })
      .catch((err) => {
        console.error('Follow-ups error:', err);
        setFollowups([]);
        setStats({ total: 0, overdue: 0, dueSoon: 0 });
        // Only show error if it's not a 404 or empty response
        if (err.status !== 404) {
          setError(err.message || 'Unable to load follow-ups.');
        }
      })
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => {
    const initialTimer = setTimeout(() => loadFollowups(), 0);
    const timer = setInterval(() => loadFollowups({ silent: true }), 5000);
    window.addEventListener('focus', loadFollowups);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(timer);
      window.removeEventListener('focus', loadFollowups);
    };
  }, [loadFollowups]);

  const filtered = followups.filter(f => {
    if (tab === 'All') return true;
    if (tab === 'Scheduled') return f.status === 'scheduled';
    if (tab === 'Due Soon') return f.status === 'due_soon';
    if (tab === 'Overdue') return f.status === 'overdue';
    return true;
  });
  const followupPagination = usePagination(filtered, 10);

  const overdueCount = stats.overdue || followups.filter(f => f.status === 'overdue').length;
  const dueSoonCount = stats.dueSoon || followups.filter(f => f.status === 'due_soon').length;

  const handleComplete = async (id) => {
    await doctorApi.completeFollowUp(id);
    loadFollowups();
  };

  const handleSetFollowUp = () => {
    if (selectedPatient && newFollowUp.date) {
      const daysDiff = Math.ceil((new Date(newFollowUp.date) - new Date()) / (1000 * 60 * 60 * 24));
      setFollowups(prev => [
        ...prev,
        {
          id: Date.now(),
          patient: selectedPatient,
          concern: 'New Follow-up',
          lastConsult: { type: 'Video', date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
          followUpDate: newFollowUp.date,
          daysRemaining: daysDiff,
          status: daysDiff < 0 ? 'overdue' : daysDiff <= 3 ? 'due_soon' : 'scheduled',
          notes: newFollowUp.notes,
          preferredMode: newFollowUp.mode
        }
      ]);
      setShowSetModal(false);
      setSelectedPatient(null);
      setNewFollowUp({ date: '', notes: '', mode: 'Video' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800">Follow-up Management</h1>
          <p className="text-slate-500 text-xs sm:text-sm">
            {overdueCount > 0 && <span className="text-red-600 font-semibold">{overdueCount} overdue </span>}
            {dueSoonCount > 0 && <span className="text-orange-600 font-semibold">· {dueSoonCount} due soon </span>}
            · {stats.total || followups.length} total follow-ups
          </p>
        </div>
        <button 
          onClick={() => { setSelectedPatient('New Patient'); setShowSetModal(true); }}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          + Set New Follow-up
        </button>
      </div>
      {error && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Configurable Follow-up Windows */}
      <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <span className="font-semibold">💡 Configurable Follow-up Reminders:</span> 
          System supports 3, 7, 14 days or custom follow-up dates. Patients receive discreet reminders.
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

      {/* Follow-ups Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <p className="font-medium text-base">Loading follow-ups...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <p className="text-2xl mb-2">📋</p>
            <p className="font-medium text-base">No follow-ups in this category</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Patient', 'Concern', 'Last Consult', 'Follow-up Date', 'Days', 'Status', 'Preferred Mode', 'Notes', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {followupPagination.paginatedItems.map(f => {
                  const s = STATUS_INFO[f.status];
                  const StatusIcon = s.icon;
                  return (
                    <tr key={f.id} className={`hover:bg-slate-50/60 transition-colors ${f.status === 'overdue' ? 'bg-red-50/30' : f.status === 'due_soon' ? 'bg-orange-50/30' : ''}`}>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-emerald-700">{f.patient.slice(-2)}</span>
                          </div>
                          <span className="text-base font-medium text-slate-800">{f.patient}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600">{f.concern}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-sm px-1.5 py-0.5 rounded-full font-medium ${TYPE_COLORS[f.lastConsult.type]}`}>{f.lastConsult.type}</span>
                          <span className="text-sm text-slate-500">{f.lastConsult.date}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600 whitespace-nowrap">{f.followUpDate}</td>
                      <td className="px-4 py-3.5 text-sm">
                        <span className={`font-medium ${f.daysRemaining < 0 ? 'text-red-600' : f.daysRemaining <= 3 ? 'text-orange-600' : 'text-slate-600'}`}>
                          {f.daysRemaining < 0 ? `${Math.abs(f.daysRemaining)} days overdue` : `${f.daysRemaining} days`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1 ${s.cls}`}>
                          <StatusIcon className="w-3 h-3" />
                          {s.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[f.preferredMode]}`}>
                          {f.preferredMode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-500 max-w-48 truncate">{f.notes}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex gap-1.5">
                          <button 
                            onClick={() => handleComplete(f.id)}
                            className="text-sm bg-emerald-500 hover:bg-emerald-600 text-white px-2.5 py-1.5 rounded-md font-medium transition-colors"
                          >
                            <CheckCircle className="w-4 h-4 inline mr-1" />
                            Complete
                          </button>
                          <button className="text-sm bg-blue-50 hover:bg-blue-100 text-blue-600 px-2 py-1.5 rounded-md font-medium transition-colors">
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination {...followupPagination} onPageChange={followupPagination.setPage} />
      </div>

      {/* Set Follow-up Modal */}
      {showSetModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs sm:text-sm font-semibold text-slate-700 mb-3">Schedule Follow-up</h4>
              <button onClick={() => setShowSetModal(false)} className="text-slate-400 hover:text-slate-600">
                <span className="text-2xl">×</span>
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Patient</label>
                <input 
                  type="text" 
                  value={selectedPatient || ''}
                  onChange={(e) => setSelectedPatient(e.target.value)}
                  placeholder="Enter patient alias"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Follow-up Date</label>
                <input 
                  type="date" 
                  value={newFollowUp.date}
                  onChange={(e) => setNewFollowUp(p => ({ ...p, date: e.target.value }))}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Preferred Mode</label>
                <select 
                  value={newFollowUp.mode}
                  onChange={(e) => setNewFollowUp(p => ({ ...p, mode: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="Video">Video</option>
                  <option value="Audio">Audio</option>
                  <option value="Chat">Chat</option>
                  <option value="Message">Message</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Notes</label>
                <textarea 
                  value={newFollowUp.notes}
                  onChange={(e) => setNewFollowUp(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Add follow-up notes..."
                  rows="3"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
                />
              </div>

              {/* Quick Preset Buttons */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Quick Presets</label>
                <div className="flex gap-2">
                  {[
                    { label: '3 Days', days: 3 },
                    { label: '7 Days', days: 7 },
                    { label: '14 Days', days: 14 },
                  ].map(({ label, days }) => {
                    const date = new Date();
                    date.setDate(date.getDate() + days);
                    return (
                      <button
                        key={days}
                        onClick={() => setNewFollowUp(p => ({ ...p, date: date.toISOString().split('T')[0] }))}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm rounded-lg font-medium transition-colors"
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setShowSetModal(false)}
                className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-lg font-medium hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button 
                onClick={handleSetFollowUp}
                disabled={!selectedPatient || !newFollowUp.date}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white py-2 rounded-lg font-medium transition"
              >
                Set Follow-up
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
