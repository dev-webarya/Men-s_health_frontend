import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { TYPE_COLORS } from '../../utils/constants/consultation';

const PENDING_REQUESTS = [
  { id: 1, type: 'Chat',    patient: 'User4729', concern: 'Erectile Dysfunction',    detail: 'Reduced performance for 3 months.',      time: '2 min ago',  urgent: true  },
  { id: 2, type: 'Message', patient: 'User1234', concern: 'Hair Loss',                detail: 'Significant thinning at the crown.',     time: '15 min ago', urgent: false },
  { id: 3, type: 'Audio',   patient: 'User8822', concern: 'Testosterone & Energy',   detail: 'Fatigue, low energy for 2 months.',      time: '1 hr ago',   urgent: false },
];

const UPCOMING_TODAY = [
  { id: 1, type: 'Video',  patient: 'User5501', concern: 'Premature Ejaculation', time: '3:00 PM', status: 'scheduled' },
  { id: 2, type: 'Audio', patient: 'User7881', concern: 'Prostate Concerns',     time: '5:30 PM', status: 'in_waiting_room' },
];

const RECENT = [
  { id: 1, type: 'Video', patient: 'User3312', concern: 'Erectile Dysfunction', date: 'Today, 11:00 AM' },
  { id: 2, type: 'Chat',  patient: 'User7891', concern: 'Low Testosterone',      date: 'Today, 9:30 AM' },
  { id: 3, type: 'Audio', patient: 'User5566', concern: 'Performance Anxiety',  date: 'Yesterday, 4:00 PM' },
];

const ONLINE_STATES = [
  { value: 'available', label: 'Available', dot: 'bg-emerald-400', text: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  { value: 'busy',      label: 'Busy',      dot: 'bg-orange-400',  text: 'text-orange-700',  bg: 'bg-orange-50 border-orange-200' },
  { value: 'offline',   label: 'Offline',   dot: 'bg-slate-400',   text: 'text-slate-600',   bg: 'bg-slate-100 border-slate-300' },
];

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const displayName = user?.name || 'Doctor';
  const [onlineStatus, setOnlineStatus] = useState('available');
  const [accepted, setAccepted]         = useState([]);
  const [declined, setDeclined]         = useState([]);

  const os = ONLINE_STATES.find(s => s.value === onlineStatus);
  const pendingActive = PENDING_REQUESTS.filter(r => !accepted.includes(r.id) && !declined.includes(r.id));

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Good morning, {displayName}</h1>
          <p className="text-slate-500 text-sm sm:text-base mt-0.5">
            You have <span className="font-semibold text-red-600">{pendingActive.length} pending request{pendingActive.length !== 1 ? 's' : ''}</span> in your instant queue.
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
          { label: 'Patients Waiting',      value: pendingActive.length.toString(), path: '/doctor/requests',      bg: 'bg-red-50',     color: 'text-red-600',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
          { label: "Today's Scheduled",     value: '4',      path: '/doctor/ongoing',       bg: 'bg-blue-50',    color: 'text-blue-600',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg> },
          { label: 'Ongoing Now',           value: '2',      path: '/doctor/ongoing',       bg: 'bg-emerald-50', color: 'text-emerald-700',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.069A1 1 0 0121 8.87V15.13a1 1 0 01-1.447.9L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg> },
          { label: 'Unread Messages',       value: '3',      path: '/doctor/messages',      bg: 'bg-indigo-50',  color: 'text-indigo-600',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg> },
          { label: 'Follow-Ups Pending',    value: '5',      path: '/doctor/patients',      bg: 'bg-orange-50',  color: 'text-orange-600',
            icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg> },
          { label: "Today's Earnings",      value: '₹3,890', path: '/doctor/earnings',      bg: 'bg-teal-50',    color: 'text-teal-700',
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

        {/* Instant Queue */}
        <div className="bg-white rounded-lg border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-800">Instant Queue</h3>
            <button onClick={() => navigate('/doctor/requests')} className="text-xs sm:text-sm text-emerald-600 hover:underline font-medium">View all</button>
          </div>
          {pendingActive.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-sm sm:text-base">All caught up — no pending requests.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-base">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    {['Type', 'Patient', 'Concern', 'Detail', 'Time', 'Status', 'Action'].map(h => (
                      <th key={h} className="text-left px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingActive.map(r => (
                    <tr key={r.id} className={`hover:bg-slate-50/60 transition-colors ${r.urgent ? 'bg-red-50/30' : ''}`}>
                      <td className="px-3 sm:px-4 py-2.5 sm:py-3.5">
                        <span className={`text-xs sm:text-sm px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[r.type]}`}>{r.type}</span>
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 sm:py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                            <span className="text-xs sm:text-sm font-bold text-emerald-700">{r.patient.slice(-2)}</span>
                          </div>
                          <span className="text-sm sm:text-base font-medium text-slate-800">{r.patient}</span>
                        </div>
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 sm:py-3.5 text-xs sm:text-sm text-slate-700 font-medium">{r.concern}</td>
                      <td className="px-3 sm:px-4 py-2.5 sm:py-3.5 text-xs sm:text-sm text-slate-600">{r.detail}</td>
                      <td className="px-3 sm:px-4 py-2.5 sm:py-3.5 text-xs sm:text-sm text-slate-500 whitespace-nowrap">{r.time}</td>
                      <td className="px-3 sm:px-4 py-2.5 sm:py-3.5">
                        {r.urgent && <span className="text-xs sm:text-sm bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold">Urgent</span>}
                        {!r.urgent && <span className="text-xs sm:text-sm text-slate-400">—</span>}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 sm:py-3.5">
                        <div className="flex gap-1.5">
                          <button onClick={() => setAccepted(p => [...p, r.id])}
                            className="text-xs sm:text-sm bg-emerald-500 hover:bg-emerald-600 text-white px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap">Accept</button>
                          <button onClick={() => setDeclined(p => [...p, r.id])}
                            className="text-xs sm:text-sm bg-red-50 hover:bg-red-100 text-red-600 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap">Decline</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {accepted.length > 0 && (
            <div className="mt-3 p-3 bg-emerald-50 rounded-lg text-sm text-emerald-700 font-medium">
              ✓ {accepted.length} accepted — go to <button onClick={() => navigate('/doctor/ongoing')} className="underline font-bold">Active / Scheduled</button> to begin.
            </div>
          )}
        </div>

      </div>

      {/* Recent consultations table */}
      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm sm:text-base font-bold text-slate-800">Recent Consultations</h3>
          <button onClick={() => navigate('/doctor/completed')} className="text-xs sm:text-sm text-emerald-600 hover:underline font-medium">View all</button>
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
              {RECENT.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <td className="py-2 pr-2 sm:py-2.5 sm:pr-4"><span className={`text-xs sm:text-sm px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[c.type]}`}>{c.type}</span></td>
                  <td className="py-2 pr-2 sm:py-2.5 sm:pr-4 text-sm sm:text-base font-medium text-slate-800">{c.patient}</td>
                  <td className="py-2 pr-2 sm:py-2.5 sm:pr-4 text-xs sm:text-sm text-slate-600">{c.concern}</td>
                  <td className="py-2 pr-2 sm:py-2.5 sm:pr-4 text-xs sm:text-sm text-slate-400 whitespace-nowrap">{c.date}</td>
                  <td className="py-2 sm:py-2.5"><button className="text-xs sm:text-sm text-blue-600 hover:underline font-medium">View Notes</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}



