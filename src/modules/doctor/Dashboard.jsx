import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import Pagination, { usePagination } from '../../components/doctor/Pagination';
import { doctorApi } from '../../apis/backendEndpoints';

const ONLINE_STATES = [
  { value: 'available', label: 'Available', dot: 'bg-emerald-400', text: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  { value: 'busy',      label: 'Busy',      dot: 'bg-orange-400',  text: 'text-orange-700',  bg: 'bg-orange-50 border-orange-200' },
  { value: 'offline',   label: 'Offline',   dot: 'bg-slate-400',   text: 'text-slate-600',   bg: 'bg-slate-100 border-slate-300' },
];

const DASHBOARD_NOTES_KEY = 'mh_dashboard_consultation_notes_v1';

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function readDashboardNotes() {
  if (!canUseStorage()) return {};
  return safeParse(window.localStorage.getItem(DASHBOARD_NOTES_KEY), {});
}

function writeDashboardNotes(notes) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(DASHBOARD_NOTES_KEY, JSON.stringify(notes));
}

function readDoctorActionLogs(consultation) {
  if (!canUseStorage()) return [];

  const typePrefix = consultation.type === 'Audio'
    ? 'mh_audio_doctor_actions_'
    : consultation.type === 'Video'
      ? 'mh_video_doctor_actions_'
      : '';

  if (!typePrefix) return [];

  const exact = safeParse(window.localStorage.getItem(`${typePrefix}${consultation.consultationId}`), []);
  if (Array.isArray(exact) && exact.length > 0) return exact;

  const collected = [];
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith(typePrefix)) continue;
    const entries = safeParse(window.localStorage.getItem(key), []);
    if (Array.isArray(entries)) collected.push(...entries);
  }

  return collected;
}

function NotesModal({ consultation, actionLogs, savedNotes, noteDraft, onNoteChange, onSave, onClose }) {
  if (!consultation) return null;

  const hasSavedNotes = savedNotes.length > 0;
  const hasActionLogs = actionLogs.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6">
      <section className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Consultation notes</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">{consultation.patientName || consultation.patient}</h2>
            <p className="mt-1 text-sm text-slate-500">{consultation.type} · {consultation.concern}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-bold text-slate-600 transition hover:bg-slate-200"
          >
            Close
          </button>
        </header>

        <div className="max-h-[calc(90vh-120px)] space-y-4 overflow-y-auto px-5 py-4">
          <div className="rounded-xl border border-slate-100">
            <div className="border-b border-slate-100 px-3 py-2 text-sm font-bold text-slate-800">Saved notes</div>
            {hasSavedNotes ? (
              savedNotes.map((note) => (
                <div key={note.id} className="border-b border-slate-100 px-3 py-2 last:border-b-0">
                  <p className="text-xs text-slate-400">{new Date(note.createdAt).toLocaleString()}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-slate-700">{note.text}</p>
                </div>
              ))
            ) : (
              <p className="px-3 py-3 text-sm text-slate-500">No dashboard notes added yet.</p>
            )}
          </div>

          {hasActionLogs && (
            <div className="rounded-xl border border-slate-100">
              <div className="border-b border-slate-100 px-3 py-2 text-sm font-bold text-slate-800">Doctor action notes</div>
              {actionLogs.map((entry) => (
                <div key={`${entry.id}-${entry.type}`} className="border-b border-slate-100 px-3 py-2 last:border-b-0">
                  <p className="text-xs font-bold uppercase tracking-wide text-teal-700">{entry.type}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-slate-700">{entry.text}</p>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <label className="mb-2 block text-sm font-bold text-slate-800">Add note</label>
            <textarea
              value={noteDraft}
              onChange={(event) => onNoteChange(event.target.value)}
              rows={4}
              placeholder="Write a note for this consultation..."
              className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
            />
            <button
              type="button"
              onClick={onSave}
              disabled={!noteDraft.trim()}
              className="mt-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save note
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const displayName = user?.name || 'Doctor';
  const [onlineStatus, setOnlineStatus] = useState('available');
  const [dashboardNotes, setDashboardNotes] = useState(() => readDashboardNotes());
  const [notesConsultation, setNotesConsultation] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [instantRequestsCount, setInstantRequestsCount] = useState(0);
  const [dashboardSummary, setDashboardSummary] = useState({
    todaysScheduledConsultations: 0,
    unreadMessages: 0,
    followUpsPending: 0,
    todaysEarnings: 0,
  });
  const [recentConsultations, setRecentConsultations] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [dashboardResult, requestsResult] = await Promise.allSettled([
        doctorApi.getDashboard(),
        doctorApi.getRequests({ type: 'All', status: 'all' }),
      ]);
      const dashboardData = dashboardResult.status === 'fulfilled' ? dashboardResult.value : null;
      const requestsData = requestsResult.status === 'fulfilled' ? requestsResult.value : null;
      const allRequests = requestsData?.requests || [];
      const pendingRequests = allRequests.filter(r => ['created', 'awaiting_payment', 'scheduled', 'in_waiting_room'].includes(r.status));
      const summary = dashboardData?.summary || {};
      const dashboardRecent = Array.isArray(dashboardData?.recentConsultations) ? dashboardData.recentConsultations : [];

      setInstantRequestsCount(Number(summary.pendingRequests ?? pendingRequests.length) || 0);
      setDashboardSummary({
        todaysScheduledConsultations: Number(summary.todaysScheduledConsultations ?? dashboardData?.stats?.todaysScheduledConsultations ?? 0) || 0,
        unreadMessages: Number(summary.unreadMessages ?? dashboardData?.stats?.unreadMessages ?? 0) || 0,
        followUpsPending: Number(summary.followUpsPending ?? dashboardData?.stats?.followupsDue ?? 0) || 0,
        todaysEarnings: Number(summary.todaysEarnings ?? dashboardData?.stats?.todaysEarnings ?? 0) || 0,
      });
      setRecentConsultations(dashboardRecent);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(() => fetchDashboardData({ silent: true }), 5000);
    window.addEventListener('focus', fetchDashboardData);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', fetchDashboardData);
    };
  }, [fetchDashboardData]);

  const os = ONLINE_STATES.find(s => s.value === onlineStatus);
  const selectedSavedNotes = notesConsultation ? dashboardNotes[notesConsultation.id] || [] : [];
  const selectedActionLogs = notesConsultation ? readDoctorActionLogs(notesConsultation) : [];
  const recentPagination = usePagination(recentConsultations, 10);

  const openNotes = (consultation) => {
    setNotesConsultation(consultation);
    setNoteDraft('');
  };

  const saveNote = () => {
    if (!notesConsultation || !noteDraft.trim()) return;

    const nextNotes = {
      ...dashboardNotes,
      [notesConsultation.id]: [
        {
          id: Date.now(),
          text: noteDraft.trim(),
          createdAt: new Date().toISOString(),
        },
        ...(dashboardNotes[notesConsultation.id] || []),
      ],
    };
    setDashboardNotes(nextNotes);
    writeDashboardNotes(nextNotes);
    setNoteDraft('');
  };

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Good morning, {displayName}</h1>
          <p className="text-slate-500 text-sm sm:text-base mt-0.5">
            You have <span className="font-semibold text-red-600">{loading ? '...' : instantRequestsCount} pending request{instantRequestsCount !== 1 ? 's' : ''}</span> in your instant queue.
          </p>
        </div>
        {/* Online status */}
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${os.bg}`}>
          <span className={`w-2.5 h-2.5 rounded-full ${os.dot} ${onlineStatus === 'available' ? 'animate-pulse' : ''}`} />
          <span className={`text-sm sm:text-base font-semibold ${os.text}`}>{os.label}</span>
          <select value={onlineStatus} onChange={e => setOnlineStatus(e.target.value)}
            className="ml-1 text-sm bg-transparent border-none outline-none text-slate-500 cursor-pointer">
            {ONLINE_STATES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* 6 stat widgets per PRD */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: 'Online Status',         value: os.label, path: '/doctor/availability', bg: 'bg-emerald-50', color: 'text-emerald-700',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z"/></svg> },
          { label: 'Patients Waiting',      value: loading ? '...' : instantRequestsCount.toString(), path: '/doctor/instant-requests',      bg: 'bg-red-50',     color: 'text-red-600',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
          { label: "Today's Scheduled Consultations", value: loading ? '...' : String(dashboardSummary.todaysScheduledConsultations), path: '/doctor/consultations?status=scheduled', bg: 'bg-blue-50', color: 'text-blue-600',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg> },
          { label: 'Unread Messages',       value: loading ? '...' : String(dashboardSummary.unreadMessages),      path: '/doctor/messages',      bg: 'bg-indigo-50',  color: 'text-indigo-600',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg> },
          { label: 'Follow-Ups Pending',    value: loading ? '...' : String(dashboardSummary.followUpsPending),      path: '/doctor/follow-ups',      bg: 'bg-orange-50',  color: 'text-orange-600',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg> },
          { label: "Today's Earnings",      value: loading ? '...' : `Rs ${dashboardSummary.todaysEarnings.toLocaleString('en-IN')}`, path: '/doctor/earnings',      bg: 'bg-teal-50',    color: 'text-teal-700',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
        ].map(s => (
          <button key={s.label} onClick={() => navigate(s.path)}
            className="bg-white rounded-lg border border-slate-200 p-3 text-left hover:shadow-sm transition-all">
            <div className={`w-7 h-7 ${s.bg} rounded-md flex items-center justify-center ${s.color} mb-2`}>{s.icon}</div>
            <p className={`text-base sm:text-lg font-extrabold ${s.color}`}>{s.value}</p>
            <p className="text-xs sm:text-sm text-slate-500 leading-tight mt-0.5">{s.label}</p>
          </button>
        ))}
      </div>

      <div className="">

      
      </div>

      {/* Recent consultations table */}
      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm sm:text-base font-bold text-slate-800">Recent Consultations</h3>
          <button onClick={() => navigate('/doctor/consultations?tab=completed')} className="text-xs sm:text-sm text-emerald-600 hover:underline font-medium">View all</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-base">
            <thead>
              <tr className="text-sm text-slate-500 uppercase tracking-wider border-b border-slate-100">
                {['Type', 'Patient', 'Concern', 'When', 'Action'].map(h => (
                  <th key={h} className="text-left pb-2.5 pr-2 sm:pr-4 text-xs sm:text-sm font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentPagination.paginatedItems.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <td className="py-2 pr-2 sm:py-2.5 sm:pr-4"><span className={`text-xs sm:text-sm px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[c.type]}`}>{c.type}</span></td>
                  <td className="py-2 pr-2 sm:py-2.5 sm:pr-4 text-sm sm:text-base font-medium text-slate-800">{c.patientName || c.patient}</td>
                  <td className="py-2 pr-2 sm:py-2.5 sm:pr-4 text-xs sm:text-sm text-slate-600">{c.concern}</td>
                  <td className="py-2 pr-2 sm:py-2.5 sm:pr-4 text-xs sm:text-sm text-slate-400 whitespace-nowrap">{c.date}</td>
                  <td className="py-2 sm:py-2.5">
                    <button
                      type="button"
                      onClick={() => openNotes(c)}
                      className="text-xs sm:text-sm text-blue-600 hover:underline font-medium"
                    >
                      View Notes
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination {...recentPagination} onPageChange={recentPagination.setPage} />
      </div>

      <NotesModal
        consultation={notesConsultation}
        actionLogs={selectedActionLogs}
        savedNotes={selectedSavedNotes}
        noteDraft={noteDraft}
        onNoteChange={setNoteDraft}
        onSave={saveNote}
        onClose={() => setNotesConsultation(null)}
      />

    </div>
  );
}



