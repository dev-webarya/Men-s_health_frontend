import React, { useState } from 'react';

const mockAuditLogs = [
  { id: 1, admin: 'Admin User', action: 'APPROVED_DOCTOR', entity: 'Dr. Rajesh Kumar', timestamp: '2026-04-06 14:30:22', details: 'Verified doctor registration' },
  { id: 2, admin: 'Admin User', action: 'ASSIGNED_DOCTOR', entity: 'Consultation #MH-4921', timestamp: '2026-04-06 13:15:10', details: 'Assigned Dr. Sneha Kapoor to consultation' },
  { id: 3, admin: 'Admin User', action: 'PRICE_CHANGE', entity: 'Video Consultation', timestamp: '2026-04-05 09:45:33', details: 'Price changed from ₹599 to ₹699' },
  { id: 4, admin: 'Admin User', action: 'REJECTED_PATIENT', entity: 'User12345', timestamp: '2026-04-05 11:20:15', details: 'Rejected due to incomplete profile' },
  { id: 5, admin: 'Admin User', action: 'PRIVACY_SETTING', entity: 'Anonymous Mode', timestamp: '2026-04-04 16:10:05', details: 'Enabled anonymous consultations' },
  // PRIVACY-FIRST: Access logs
  { id: 6, admin: 'Admin User', action: 'VIEWED_FULL_DATA', entity: 'Consultation #MH-4916', timestamp: '2026-04-06 10:30:15', details: 'Reason: Patient complaint review' },
  { id: 7, admin: 'Admin User', action: 'UNLOCKED_CONVERSATION', entity: 'Thread THR003', timestamp: '2026-04-06 14:30:00', details: 'Reason: Complaint investigation' },
  { id: 8, admin: 'Admin User', action: 'REVIEWED_COMPLAINT', entity: 'Complaint CMP003', timestamp: '2026-04-05 10:30:00', details: 'Full access granted for review' },
];

export default function AdminAuditLogs() {
  const [logs] = useState(mockAuditLogs);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = logs.filter(l => {
    const matchFilter = filter === 'all' || l.action.includes(filter);
    const matchSearch = l.entity.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const actionStyles = {
    APPROVED_DOCTOR: 'bg-emerald-100 text-emerald-700',
    APPROVED_PATIENT: 'bg-emerald-100 text-emerald-700',
    REJECTED_DOCTOR: 'bg-red-100 text-red-600',
    REJECTED_PATIENT: 'bg-red-100 text-red-600',
    ASSIGNED_DOCTOR: 'bg-blue-100 text-blue-700',
    PRICE_CHANGE: 'bg-orange-100 text-orange-700',
    PRIVACY_SETTING: 'bg-purple-100 text-purple-700',
    // PRIVACY-FIRST: Access log styles
    VIEWED_FULL_DATA: 'bg-amber-100 text-amber-700',
    UNLOCKED_CONVERSATION: 'bg-amber-100 text-amber-700',
    REVIEWED_COMPLAINT: 'bg-blue-100 text-blue-700',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Audit Logs</h1>
        <p className="text-slate-500 text-base">Track all administrative actions</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by entity or action…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Action Type:</span>
          {['all', 'APPROVED', 'REJECTED', 'ASSIGNED', 'PRICE', 'PRIVACY'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Admin', 'Action', 'Entity', 'Details', 'Timestamp'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(l => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-sm text-slate-500">#{l.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{l.admin}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${actionStyles[l.action] || 'bg-slate-100 text-slate-600'}`}>
                    {l.action.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{l.entity}</td>
                <td className="px-4 py-3 text-slate-500 text-sm">{l.details}</td>
                <td className="px-4 py-3 text-slate-400 text-sm">{l.timestamp}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-slate-400">No audit logs found.</div>
        )}
      </div>
    </div>
  );
}
