import React, { useState } from 'react';

// PRIVACY-FIRST: Complaints with full access on review
const mockComplaints = [
  {
    id: 'CMP001',
    userAlias: 'User9811',
    userFullName: 'Arjun Mehta',
    userType: 'patient',
    subject: 'Doctor did not show up',
    description: 'I booked a video consultation for 2 PM but the doctor never joined the call. I waited for 30 minutes.',
    priority: 'high',
    status: 'open',
    date: 'Apr 6, 2026',
    consultationId: '#MH-4920',
    // FULL ACCESS granted when reviewed
    fullDataAccess: false,
    accessLog: null
  },
  {
    id: 'CMP002',
    userAlias: 'Dr. Kapoor',
    userFullName: 'Dr. Sneha Kapoor',
    userType: 'doctor',
    subject: 'Payment not received',
    description: 'My consultation fee for session #MH-4918 has not been credited to my account.',
    priority: 'medium',
    status: 'open',
    date: 'Apr 5, 2026',
    consultationId: '#MH-4918',
    fullDataAccess: false,
    accessLog: null
  },
  {
    id: 'CMP003',
    userAlias: 'User4423',
    userFullName: 'Rahul Sharma',
    userType: 'patient',
    subject: 'App crashed during call',
    description: 'The app crashed multiple times during my audio consultation.',
    priority: 'low',
    status: 'resolved',
    date: 'Apr 4, 2026',
    consultationId: null,
    fullDataAccess: true,
    accessLog: { admin: 'Admin User', action: 'Reviewed Case', timestamp: '2026-04-05 10:30:00' }
  },
];

const currentAdmin = 'Admin User';

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState(mockComplaints);
  const [filter, setFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  const filtered = complaints.filter(c => {
    const matchFilter = filter === 'all' || c.status === filter;
    const matchPriority = priorityFilter === 'all' || c.priority === priorityFilter;
    const matchSearch = c.userAlias.toLowerCase().includes(search.toLowerCase()) ||
      c.subject.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchPriority && matchSearch;
  });

  const priorityStyles = {
    low: 'bg-slate-100 text-slate-500',
    medium: 'bg-blue-100 text-blue-700',
    high: 'bg-red-100 text-red-600',
  };

  const statusStyles = {
    open: 'bg-orange-100 text-orange-700',
    escalated: 'bg-red-100 text-red-600',
    resolved: 'bg-emerald-100 text-emerald-700',
  };

  const changeStatus = (id, status) => setComplaints(prev => prev.map(c => c.id === id ? { ...c, status } : c));

  // PRIVACY-FIRST: Review case - grants full access automatically
  const handleReviewCase = (complaint) => {
    const updatedComplaint = {
      ...complaint,
      fullDataAccess: true,
      accessLog: {
        admin: currentAdmin,
        action: 'Reviewed Case',
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19)
      }
    };

    setComplaints(prev => prev.map(c => c.id === complaint.id ? updatedComplaint : c));
    setSelectedComplaint(updatedComplaint);

    // Log for audit
    console.log(`[AUDIT] ${currentAdmin} reviewed complaint ${complaint.id} - Full access granted`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Complaint Management</h1>
        <p className="text-slate-500 text-base">{complaints.filter(c => c.status === 'open').length} open complaints · {complaints.filter(c => c.priority === 'high').length} high priority</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by user or subject…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Status:</span>
          {['all', 'open', 'escalated', 'resolved'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f}</button>
          ))}
          <span className="text-base text-slate-400 self-center ml-2">Priority:</span>
          {['all', 'low', 'medium', 'high'].map(f => (
            <button key={f} onClick={() => setPriorityFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${priorityFilter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'User', 'Type', 'Subject', 'Priority', 'Status', 'Date', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(c => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{c.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">
                  <div className="flex items-center gap-2">
                    <span>{c.userAlias}</span>
                    {c.fullDataAccess && <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Reviewed</span>}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600 capitalize">{c.userType}</td>
                <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{c.subject}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${priorityStyles[c.priority]}`}>{c.priority}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[c.status]}`}>{c.status}</span>
                </td>
                <td className="px-4 py-3 text-slate-400">{c.date}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => c.fullDataAccess ? setSelectedComplaint(c) : handleReviewCase(c)}
                      className="text-base bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-100 font-medium"
                    >
                      {c.fullDataAccess ? 'View Details' : 'Review Case'}
                    </button>
                    {c.status !== 'resolved' && (
                      <button onClick={() => changeStatus(c.id, 'resolved')} className="text-base bg-emerald-50 text-emerald-700 px-2 py-1 rounded-lg hover:bg-emerald-100">Resolve</button>
                    )}
                    {c.status !== 'escalated' && c.priority === 'high' && (
                      <button onClick={() => changeStatus(c.id, 'escalated')} className="text-base bg-red-50 text-red-600 px-2 py-1 rounded-lg hover:bg-red-100">Escalate</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Complaint Detail Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedComplaint(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Complaint Details</h2>
              <button onClick={() => setSelectedComplaint(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400">✕</button>
            </div>
            <div className="p-6 space-y-4">
              {/* Header Info */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Complaint ID</p>
                  <p className="text-base font-mono text-slate-800">{selectedComplaint.id}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Status</p>
                  <span className={`text-base px-3 py-1 rounded-full font-medium ${statusStyles[selectedComplaint.status]}`}>{selectedComplaint.status}</span>
                </div>
              </div>

              {/* User Info */}
              <div className="p-4 bg-slate-50 rounded-xl">
                <p className="text-sm text-slate-500 uppercase font-semibold mb-2">From</p>
                <div className="flex items-center gap-2">
                  <p className="text-base font-semibold text-slate-800">{selectedComplaint.fullDataAccess ? selectedComplaint.userFullName : selectedComplaint.userAlias}</p>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full capitalize">{selectedComplaint.userType}</span>
                  {!selectedComplaint.fullDataAccess && <span className="text-xs text-slate-400">(Alias)</span>}
                </div>
              </div>

              {/* Subject & Description */}
              <div>
                <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Subject</p>
                <p className="text-base text-slate-800 p-3 bg-slate-50 rounded-lg">{selectedComplaint.subject}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Description</p>
                <p className="text-base text-slate-700 p-3 bg-slate-50 rounded-lg">{selectedComplaint.description}</p>
              </div>

              {/* Related Consultation */}
              {selectedComplaint.consultationId && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <p className="text-sm font-medium text-amber-800">Related Consultation</p>
                  <p className="text-base text-amber-700 font-mono">{selectedComplaint.consultationId}</p>
                  <p className="text-sm text-amber-600 mt-1">Full access granted to this consultation</p>
                </div>
              )}

              {/* Access Log */}
              {selectedComplaint.accessLog && (
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Access Log</p>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg text-sm">
                    <span className="text-blue-600">👤</span>
                    <div className="flex-1">
                      <p className="font-medium text-slate-800">{selectedComplaint.accessLog.admin}</p>
                      <p className="text-slate-600">{selectedComplaint.accessLog.action}</p>
                    </div>
                    <p className="text-slate-400 text-xs">{selectedComplaint.accessLog.timestamp}</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                {selectedComplaint.status !== 'resolved' && (
                  <button
                    onClick={() => {
                      changeStatus(selectedComplaint.id, 'resolved');
                      setSelectedComplaint(null);
                    }}
                    className="flex-1 bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-emerald-700"
                  >
                    Mark as Resolved
                  </button>
                )}
                <button onClick={() => setSelectedComplaint(null)} className="flex-1 border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
